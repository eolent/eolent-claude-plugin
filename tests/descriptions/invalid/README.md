Description format: 1

# Shop: a test description

A made-up shop with mistakes on purpose, the fixture of `scripts/check.mjs` for the `validate-description` skill.

## Declaration

Source: Shop

Read: everything of a made-up repository; no database.

## The application in one page

Customers place orders with lines.

## Modules

| Module | Letter | Needs | Tables | Why on its own |
|---|---|---|---|---|
| Customers | C | - | `shop_customer` | Who buys. |
| Orders | O | Customers | `shop_order`, `shop_orderline`, `shop_comment` | What is bought. |

## Build order

1. Orders
2. Customers
