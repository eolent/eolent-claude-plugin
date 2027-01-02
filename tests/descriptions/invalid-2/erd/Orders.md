# Orders

### Order

Source table: `shop_order`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| customer | reference to Customer | yes | `shop_order.customer_id` |
| total | amount of money, CZK | yes | `shop_order.total` |
| tax | amount of money, CZK | yes | `shop_order.tax_state` + `shop_order.tax_town` |
| enteredBy | user identifier | no | `shop_order.created_by_id` |

### OrderLine

Source table: `shop_orderline`
Joined: `shop_order` on `order_id`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| order | reference to Order | yes | `shop_orderline.order_id` |
| quantity | whole number | yes | `shop_orderline.quantity` |
| note | text, 200 | no | new |

### Comment

Source table: `shop_comment`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| subject | reference to Order or Customer | yes | `shop_comment.content_type_id`, `shop_comment.object_id` |
| text | text | yes | `shop_comment.text` |
