/** Two lines. As the button that closes the menu, they turn into a cross. */
export function Burger({ crossed = false }: { crossed?: boolean }) {
  return (
    <span aria-hidden className="burger" data-crossed={crossed || undefined}>
      <span />
      <span />
    </span>
  );
}
