/**
 * File: features/resident-app/nav.test.mts
 * Purpose: The resident app's tabs: modules and permissions, the lit tab. Run: npm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { activeTab, tabsFor } from "./nav.ts";

const hrefs = (modules: string[], permissions: string[]) => tabsFor({ modules, permissions }).map((t) => t.href);

test("shows a tab only with its module and permission", () => {
    assert.deepEqual(hrefs([], ["*"]), ["/dashboard", "/more"]);
    assert.deepEqual(hrefs(["maintenance", "privileges"], ["work-requests.view", "my-privileges.view"]), ["/dashboard", "/work-requests", "/booking", "/my-card", "/more"]);
    assert.deepEqual(hrefs(["maintenance"], []), ["/dashboard", "/more"]);
});

test("lights the tab a page belongs to", () => {
    assert.equal(activeTab("/book/abc"), "/booking");
    assert.equal(activeTab("/booking"), "/booking");
    assert.equal(activeTab("/messages/1"), "/messages");
    assert.equal(activeTab("/ask"), "/messages");
    assert.equal(activeTab("/somewhere"), undefined);
});
