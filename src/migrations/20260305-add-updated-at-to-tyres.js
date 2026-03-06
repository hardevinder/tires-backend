/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  const hasTable = await knex.schema.hasTable("tyres");
  if (!hasTable) return;

  const hasColumn = await knex.schema.hasColumn("tyres", "updated_at");
  if (hasColumn) return;

  await knex.schema.alterTable("tyres", (table) => {
    table.timestamp("updated_at").nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  const hasTable = await knex.schema.hasTable("tyres");
  if (!hasTable) return;

  const hasColumn = await knex.schema.hasColumn("tyres", "updated_at");
  if (!hasColumn) return;

  await knex.schema.alterTable("tyres", (table) => {
    table.dropColumn("updated_at");
  });
};