# Inventory

### `shop_customer`

Primary key `id`, whole number, generated.

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| name | varchar(100) | no | | | the customer's name |

### `shop_order`

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| customer_id | integer | no | | `shop_customer.id`, restrict | who ordered |
| total | numeric(12,2) | no | 0 | | total: yes |

### shop_orderline

| Column | Type | Null | Default | Reference | Meaning |
|---|---|---|---|---|---|
| id | integer | no | sequence | | key |
| order_id | integer | no | | `shop_order.id`, cascade | the order |
| quantity | integer | no | 1 | | total: yes |

### `shop_extra`

Not in a module.

## Tables no module takes

### `django_session`

Framework-internal.

## Database objects

None.

## Other programs

None.
