/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("users");
  if (exists) return;

  await knex.schema.createTable("users", (table) => {
    table.increments("id").unsigned().primary();
    table.string("name", 120).notNullable();
    table.string("email", 160).notNullable().unique();
    table.string("password_hash", 255).notNullable();

    table.enu("role", ["ADMIN", "STAFF"], { useNative: true, enumName: "user_role" })
      .notNullable()
      .defaultTo("ADMIN");

    table.boolean("active").notNullable().defaultTo(true);

    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("users");
};