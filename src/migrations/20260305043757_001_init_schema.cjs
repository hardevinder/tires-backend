// src/migrations/20260305043757_001_init_schema.cjs

/**
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  // categories
  await knex.schema.createTable("categories", (t) => {
    t.increments("id").primary();
    t.string("title", 80).notNullable();
    t.string("slug", 100).notNullable().unique();
    t.string("description", 255).nullable();
    t.boolean("active").notNullable().defaultTo(true);
    t.timestamp("created_at").defaultTo(knex.fn.now());
  });

  // tyres
  await knex.schema.createTable("tyres", (t) => {
    t.increments("id").primary();

    t
      .integer("category_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("categories")
      .onDelete("RESTRICT");

    t.string("brand", 80).notNullable();
    t.string("name", 120).notNullable();
    t.string("size", 40).notNullable();

    t.string("sku", 80).nullable().unique();
    t.string("image_url", 255).nullable();

    t.json("specs_json").nullable();
    t.integer("stock_qty").notNullable().defaultTo(0);

    t.boolean("active").notNullable().defaultTo(true);
    t.timestamp("created_at").defaultTo(knex.fn.now());

    t.index(["category_id"], "idx_tyres_category");
    t.index(["brand"], "idx_tyres_brand");
    t.index(["size"], "idx_tyres_size");
  });

  // bookings
  await knex.schema.createTable("bookings", (t) => {
    t.increments("id").primary();

    t.string("customer_name", 120).notNullable();
    t.string("phone", 30).notNullable();

    t.string("city", 80).nullable();
    t.string("vehicle_make_model", 140).nullable();
    t.string("vehicle_year", 10).nullable();

    t.text("notes").nullable();
    t.date("preferred_date").nullable();
    t.string("preferred_time", 40).nullable();

    t
      .enu("status", ["PENDING", "CONFIRMED", "CANCELLED", "DELIVERED"], {
        useNative: false,
        enumName: "booking_status",
      })
      .notNullable()
      .defaultTo("PENDING");

    t.timestamp("created_at").defaultTo(knex.fn.now());

    t.index(["status"], "idx_bookings_status");
    t.index(["phone"], "idx_bookings_phone");
  });

  // booking_items
  await knex.schema.createTable("booking_items", (t) => {
    t.increments("id").primary();

    t
      .integer("booking_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("bookings")
      .onDelete("CASCADE");

    t
      .integer("tyre_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("tyres")
      .onDelete("RESTRICT");

    t.integer("qty").notNullable().defaultTo(1);
    t.timestamp("created_at").defaultTo(knex.fn.now());

    t.index(["booking_id"], "idx_bi_booking");
    t.index(["tyre_id"], "idx_bi_tyre");
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("booking_items");
  await knex.schema.dropTableIfExists("bookings");
  await knex.schema.dropTableIfExists("tyres");
  await knex.schema.dropTableIfExists("categories");
};