/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  await knex.schema.createTable("users", (t) => {
    t.increments("id").primary();

    t.string("name", 120).notNullable();
    t.string("email", 160).notNullable().unique();
    t.string("password_hash", 255).notNullable();

    t
      .enu("role", ["ADMIN", "STAFF"], { useNative: false, enumName: "user_role" })
      .notNullable()
      .defaultTo("ADMIN");

    t.boolean("active").notNullable().defaultTo(true);

    t.timestamp("created_at").defaultTo(knex.fn.now());
    t.timestamp("updated_at").nullable();

    t.index(["role"], "idx_users_role");
    t.index(["active"], "idx_users_active");
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("users");
};