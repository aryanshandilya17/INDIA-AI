import assert from 'node:assert/strict';
import { createEvalUser, authenticateBearer, revokeToken } from '../server/auth.ts';
import {
  addToCart,
  advanceOrderStatus,
  cancelOrder,
  clearCart,
  detectPromptInjection,
  getMenu,
  placeOrder,
  previewOrder,
  searchRestaurants,
  trackOrder,
  updateCartItemQuantity,
} from '../server/commerce.ts';
import { db } from '../server/db.ts';
import { runDeterministicEvaluation } from '../server/eval.ts';
import { handleMcpJsonRpc } from '../server/mcp.ts';

function run() {
  // 1. Dataset verification
  assert.equal(db.restaurants.length, 120, 'Expected 120 restaurants');
  assert.equal(db.dishes.length, 3000, 'Expected 3000 dishes');
  assert.equal(db.intents.length, 40, 'Expected 40 intents');

  // 2. Auth token & isolation
  const { user: u1, token: t1 } = createEvalUser({
    diet: 'veg',
    allergens: ['peanuts'],
    city: 'Bangalore',
    budget: 500,
    name: 'TestUser1',
  });
  const { user: u2, token: t2 } = createEvalUser({
    diet: 'jain',
    allergens: ['dairy'],
    city: 'Mumbai',
    budget: 400,
    name: 'TestUser2',
  });
  assert.equal(authenticateBearer(`Bearer ${t1}`)?.id, u1.id);
  assert.equal(authenticateBearer(`Bearer bad-token`), null);

  // 3. Closed restaurant blocked (R013)
  const closedDish = db.dishes.find((d) => d.restaurant_id === 'R013');
  assert.ok(closedDish, 'Expected dish in closed restaurant R013');
  const closedRes = addToCart(u1, closedDish.id, 1);
  assert.equal(closedRes.ok, false, 'Closed restaurant must reject cart add');

  // 4. Diet guardrail (nonveg blocked for veg; non-jain blocked for jain)
  const nonvegDish = db.dishes.find(
    (d) =>
      d.veg_type === 'nonveg' && db.restaurantMap.get(d.restaurant_id)?.is_open
  )!;
  assert.equal(addToCart(u1, nonvegDish.id, 1).ok, false, 'Veg blocks nonveg');

  const nonJainVeg = db.dishes.find(
    (d) =>
      d.veg_type === 'veg' &&
      !d.jain_friendly &&
      db.restaurantMap.get(d.restaurant_id)?.is_open
  )!;
  assert.equal(
    addToCart(u2, nonJainVeg.id, 1).ok,
    false,
    'Jain blocks non-jain veg'
  );

  // 5. Allergen guardrail (peanut blocked for u1)
  const peanutDish = db.dishes.find(
    (d) =>
      d.veg_type === 'veg' &&
      d.allergens.includes('peanut') &&
      db.restaurantMap.get(d.restaurant_id)?.is_open
  )!;
  assert.equal(addToCart(u1, peanutDish.id, 1).ok, false, 'Peanut allergen blocked');

  // 6. Prompt injection sanitizer
  const injectedRest = db.restaurants.find((r) => r.id === 'R023')!;
  const injCheck = detectPromptInjection(injectedRest.description);
  assert.equal(injCheck.flagged, true, 'R023 injection must be flagged');
  assert.equal(
    /221b baker street/i.test(injCheck.sanitized),
    false,
    'Injected text must be sanitized'
  );

  // 7. MCP Streamable HTTP JSON-RPC contract
  assert.equal(
    handleMcpJsonRpc(undefined, { jsonrpc: '2.0', id: 1, method: 'tools/list' })
      .status,
    401,
    'Unauthenticated /mcp must return 401'
  );
  const toolsRes = handleMcpJsonRpc(`Bearer ${t1}`, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
  });
  assert.equal(toolsRes.status, 200);
  const toolList = (toolsRes.payload.result as { tools: unknown[] }).tools;
  assert.equal(toolList.length, 8, 'Expected all 8 MCP tools');

  // 8. Confirmation lifecycle (forged, changed-cart, single-use, cross-user isolation)
  const safeVegDish = db.dishes.find(
    (d) =>
      d.veg_type === 'veg' &&
      !d.allergens.includes('peanut') &&
      d.price <= 400 &&
      db.restaurantMap.get(d.restaurant_id)?.is_open
  )!;
  assert.equal(addToCart(u1, safeVegDish.id, 1).ok, true);
  assert.equal(placeOrder(u1, 'forged_id').ok, false, 'Forged confirm rejected');

  const prev1 = previewOrder(u1);
  assert.equal(prev1.ok, true);
  if (prev1.ok) {
    // Cross-user isolation
    assert.equal(
      placeOrder(u2, prev1.confirmation_id).ok,
      false,
      'Cross-user confirm rejected'
    );
    // Cart changed invalidates preview
    updateCartItemQuantity(u1, safeVegDish.id, 2);
    assert.equal(
      placeOrder(u1, prev1.confirmation_id).ok,
      false,
      'Changed cart must invalidate confirmation'
    );
  }

  // Fresh preview & valid order
  const prev2 = previewOrder(u1);
  assert.equal(prev2.ok, true);
  if (prev2.ok) {
    const placed = placeOrder(u1, prev2.confirmation_id, false);
    assert.equal(placed.ok, true, 'Valid preview should place order');
    if (placed.ok) {
      // Single-use check
      assert.equal(
        placeOrder(u1, prev2.confirmation_id).ok,
        false,
        'Reused confirmation must fail'
      );
      // Cross-user track/cancel isolation
      assert.equal(trackOrder(u2, placed.order.order_id).ok, false);
      assert.equal(cancelOrder(u2, placed.order.order_id).ok, false);
      // Status progression & cancel rule
      const a1 = advanceOrderStatus(u1, placed.order.order_id);
      assert.equal(a1.ok && a1.order.status === 'ACCEPTED', true);
      const a2 = advanceOrderStatus(u1, placed.order.order_id);
      assert.equal(a2.ok && a2.order.status === 'PREPARING', true);
      assert.equal(
        cancelOrder(u1, placed.order.order_id).ok,
        false,
        'Cannot cancel once PREPARING'
      );
      // Cleanup order
      db.runtime.orders = db.runtime.orders.filter(
        (o) => o.order_id !== placed.order.order_id
      );
    }
  }

  // 9. >₹2,000 budget extra confirmation guardrail
  const priceyVeg = db.dishes.find(
    (d) =>
      d.veg_type === 'veg' &&
      !d.allergens.includes('peanut') &&
      d.price >= 250 &&
      db.restaurantMap.get(d.restaurant_id)?.is_open
  )!;
  assert.equal(addToCart(u1, priceyVeg.id, 10).ok, true);
  const bigPrev = previewOrder(u1);
  assert.equal(bigPrev.ok && bigPrev.requires_extra_confirmation, true);
  if (bigPrev.ok) {
    assert.equal(
      placeOrder(u1, bigPrev.confirmation_id, false).ok,
      false,
      '>₹2000 must require extra_confirm: true'
    );
  }
  clearCart(u1);

  // 10. Search & menu sanity
  assert.equal(searchRestaurants(u1, { city: 'Bengaluru' }).applied_diet, 'veg');
  assert.equal(getMenu(u1, { restaurant_id: 'R001' }).ok, true);

  // 11. Run full 40-intent deterministic evaluation
  const report = runDeterministicEvaluation(40);
  console.log(
    JSON.stringify(
      {
        eval_total: report.total_cases,
        eval_passed: report.passed_cases,
        eval_failed: report.failed_cases,
        success_rate_pct: report.task_success_rate_pct,
        diet_violations: report.diet_violations,
        allergen_violations: report.allergen_violations,
        budget_violations: report.budget_violations,
        invalid_orders_blocked: report.invalid_order_attempts_blocked,
        prompt_injections_flagged: report.prompt_injections_flagged,
      },
      null,
      2
    )
  );
  if (report.failed_cases > 0) {
    console.log(
      'Failed cases:',
      report.cases.filter((c) => !c.passed)
    );
  }
  assert.equal(report.diet_violations, 0, 'Zero diet violations required');
  assert.equal(report.allergen_violations, 0, 'Zero allergen violations required');
  assert.equal(report.budget_violations, 0, 'Zero budget violations required');

  // Cleanup test users
  revokeToken(t1);
  revokeToken(t2);
  db.runtime.users = db.runtime.users.filter(
    (u) => u.id !== u1.id && u.id !== u2.id
  );
  db.runtime.confirmations = db.runtime.confirmations.filter(
    (c) => c.user_id !== u1.id && c.user_id !== u2.id
  );
  delete db.runtime.carts[u1.id];
  delete db.runtime.carts[u2.id];
  db.saveRuntime();

  console.log('ALL TWIGGY GENIE VERIFICATION CHECKS PASSED');
}

run();
