package main

import (
	"math"
	"strconv"
	"strings"
)

// Product mirrors the product object from js/data.js (practice 15):
// strings, numbers and a boolean.
type Product struct {
	ID              string
	Title           string
	Category        string
	Price           float64
	DiscountPercent float64
	Rating          float64
	IsAvailable     bool
}

// FormatPrice rounds the price and groups thousands the Russian way:
// 7641.5 -> "7 642 руб.", like toLocaleString('ru-RU') in js/main.js.
func FormatPrice(price float64) string {
	return groupThousands(int64(math.Round(price))) + " руб."
}

// CalculateDiscount returns the discount amount in rubles.
func CalculateDiscount(price, discountPercent float64) float64 {
	return price * discountPercent / 100
}

// CalculateFinalPrice returns the price after the discount.
func CalculateFinalPrice(price, discountPercent float64) float64 {
	discountValue := CalculateDiscount(price, discountPercent)
	return price - discountValue
}

// GetProductStatus says whether the product can be bought now.
func GetProductStatus(item Product) string {
	if item.IsAvailable {
		return "В наличии"
	}
	return "Нет в наличии"
}

// CreateProductSummary builds a one-line description of the product.
func CreateProductSummary(item Product) string {
	finalPrice := CalculateFinalPrice(item.Price, item.DiscountPercent)
	status := GetProductStatus(item)
	return item.Title + " — " + FormatPrice(finalPrice) + ", " + strings.ToLower(status) + "."
}

// IsGoodDeal combines comparison and logical operators: an in-stock product
// with a discount of at least 10% or a rating above 4.7.
func IsGoodDeal(item Product) bool {
	return item.IsAvailable && (item.DiscountPercent >= 10 || item.Rating > 4.7)
}

func groupThousands(n int64) string {
	sign := ""
	if n < 0 {
		sign, n = "-", -n
	}
	digits := strconv.FormatInt(n, 10)
	var b strings.Builder
	for i, d := range digits {
		if i > 0 && (len(digits)-i)%3 == 0 {
			b.WriteByte(' ')
		}
		b.WriteRune(d)
	}
	return sign + b.String()
}
