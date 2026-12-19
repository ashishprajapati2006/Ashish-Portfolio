export default function Link({ href, children, onClick, ...rest }) {
  return (
    <a
      {...rest}
      href={"#" + href}
      onClick={(e) => {
        onClick?.(e);
        if (location.hash.slice(1) === href) scrollTo(0, 0);
      }}
    >
      {children}
    </a>
  );
}
