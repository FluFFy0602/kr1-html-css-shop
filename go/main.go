// Command go prints the results of the practice 15 product functions
// (price formatting, discount, final price, status, summary) to the terminal.
//
// Run from the repository root: go -C go run .
package main

import (
	"fmt"
	"os"
	"text/tabwriter"
)

// product is the "product of the week" from js/data.js.
var product = Product{
	ID:              "pulse-2",
	Title:           "Умные часы Pulse 2",
	Category:        "Аксессуары",
	Price:           8990,
	DiscountPercent: 15,
	Rating:          4.8,
	IsAvailable:     true,
}

// catalog is a few more products from js/data.js, including one out of stock.
var catalog = []Product{
	{ID: "vector-14", Title: "Ноутбук Vector 14", Category: "Ноутбуки", Price: 54990, DiscountPercent: 10, Rating: 4.5, IsAvailable: true},
	{ID: "studio-pro", Title: "Наушники Studio Pro", Category: "Наушники", Price: 7990, DiscountPercent: 0, Rating: 4.4, IsAvailable: false},
	{ID: "charge-20000", Title: "Power Bank Charge 20000", Category: "Аксессуары", Price: 2990, DiscountPercent: 20, Rating: 4.6, IsAvailable: true},
	{ID: "nova-lite", Title: "Смартфон Nova Lite", Category: "Смартфоны", Price: 12990, DiscountPercent: 0, Rating: 4.3, IsAvailable: true},
}

func main() {
	fmt.Println("Товар недели")
	w := tabwriter.NewWriter(os.Stdout, 0, 0, 2, ' ', 0)
	fmt.Fprintf(w, "  id\t%s\n", product.ID)
	fmt.Fprintf(w, "  title\t%s\n", product.Title)
	fmt.Fprintf(w, "  category\t%s\n", product.Category)
	fmt.Fprintf(w, "  price\t%v\n", product.Price)
	fmt.Fprintf(w, "  discountPercent\t%v\n", product.DiscountPercent)
	fmt.Fprintf(w, "  rating\t%v\n", product.Rating)
	fmt.Fprintf(w, "  isAvailable\t%v\n", product.IsAvailable)
	w.Flush()

	fmt.Println()
	fmt.Println("Результаты функций")
	w = tabwriter.NewWriter(os.Stdout, 0, 0, 2, ' ', 0)
	fmt.Fprintf(w, "  FormatPrice(price)\t%s\n", FormatPrice(product.Price))
	fmt.Fprintf(w, "  CalculateDiscount(price, discountPercent)\t%v\n", CalculateDiscount(product.Price, product.DiscountPercent))
	fmt.Fprintf(w, "  CalculateFinalPrice(price, discountPercent)\t%v\n", CalculateFinalPrice(product.Price, product.DiscountPercent))
	fmt.Fprintf(w, "  GetProductStatus(product)\t%s\n", GetProductStatus(product))
	fmt.Fprintf(w, "  CreateProductSummary(product)\t%s\n", CreateProductSummary(product))
	fmt.Fprintf(w, "  IsGoodDeal(product)\t%v\n", IsGoodDeal(product))
	w.Flush()

	fmt.Println()
	fmt.Println("Краткие описания других товаров")
	for _, item := range catalog {
		fmt.Println("  " + CreateProductSummary(item))
	}
}
