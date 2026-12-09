package main

import "testing"

func TestFormatPrice(t *testing.T) {
	cases := map[float64]string{
		0:       "0 руб.",
		990:     "990 руб.",
		7641.5:  "7 642 руб.",
		54990:   "54 990 руб.",
		1234567: "1 234 567 руб.",
	}
	for price, want := range cases {
		if got := FormatPrice(price); got != want {
			t.Errorf("FormatPrice(%v) = %q, want %q", price, got, want)
		}
	}
}

func TestPrices(t *testing.T) {
	if got := CalculateDiscount(8990, 15); got != 1348.5 {
		t.Errorf("CalculateDiscount = %v, want 1348.5", got)
	}
	if got := CalculateFinalPrice(8990, 15); got != 7641.5 {
		t.Errorf("CalculateFinalPrice = %v, want 7641.5", got)
	}
	if got := CalculateFinalPrice(7990, 0); got != 7990 {
		t.Errorf("CalculateFinalPrice without discount = %v, want 7990", got)
	}
}

func TestStatusAndSummary(t *testing.T) {
	if got := CreateProductSummary(product); got != "Умные часы Pulse 2 — 7 642 руб., в наличии." {
		t.Errorf("summary = %q", got)
	}
	out := Product{Title: "Наушники Studio Pro", Price: 7990, IsAvailable: false}
	if got := GetProductStatus(out); got != "Нет в наличии" {
		t.Errorf("status = %q", got)
	}
	if got := CreateProductSummary(out); got != "Наушники Studio Pro — 7 990 руб., нет в наличии." {
		t.Errorf("summary = %q", got)
	}
}

func TestIsGoodDeal(t *testing.T) {
	if !IsGoodDeal(product) {
		t.Error("product of the week should be a good deal")
	}
	if IsGoodDeal(Product{DiscountPercent: 50, Rating: 5, IsAvailable: false}) {
		t.Error("an out-of-stock product is never a good deal")
	}
	if IsGoodDeal(Product{DiscountPercent: 5, Rating: 4.7, IsAvailable: true}) {
		t.Error("5% discount and rating 4.7 is not a good deal")
	}
}
