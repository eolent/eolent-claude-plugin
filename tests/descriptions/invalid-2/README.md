Description format: 2

# Shop: a test description

A made-up shop, the fixture of `scripts/check.mjs` for the `validate-description` skill.

## Declaration

Source: shop

Read: everything of a made-up repository; no database.

## The application in one page

Customers place orders with lines.

## Modules

| Module | Letter | Needs | Tables | Why on its own |
|---|---|---|---|---|
| Customers | C | - | `shop_customer`, `shop_profile` | Who buys. |
| Orders | O | Customers | `shop_order`, `shop_orderline`, `shop_comment` | What is bought. |

## Build order

1. Customers
2. Orders

## Load order

1. Orders.Order
2. Customers.Customer
3. Orders.OrderLine
4. Customers.Customer: nickname, name
