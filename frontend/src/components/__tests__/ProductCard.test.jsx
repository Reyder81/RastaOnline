import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ProductCard from "../ProductCard";

describe("ProductCard", () => {
  const product = {
    id: 1,
    name: "Test Product",
    price: 12345,
    unit: "шт",
    image: "",
  };

  test("renders product name and price", () => {
    render(
      <ProductCard
        product={product}
        onAddToCart={() => {}}
        onOpenModal={() => {}}
      />
    );
    expect(screen.getByText(/Test Product/i)).toBeInTheDocument();
    expect(screen.getByText(/12345/)).toBeInTheDocument();
  });

  test("calls onAddToCart when add button clicked", () => {
    const onAddToCart = jest.fn();
    render(
      <ProductCard
        product={product}
        onAddToCart={onAddToCart}
        onOpenModal={() => {}}
      />
    );

    const btn =
      screen.getByRole("button", { name: /Добавить/i }) ||
      screen.getByText("+");
    // click the add button
    fireEvent.click(btn);
    expect(onAddToCart).toHaveBeenCalled();
  });
});
