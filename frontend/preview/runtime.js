import {
  jsx as reactJsx,
  jsxs as reactJsxs,
  Fragment,
} from "react/jsx-runtime";
export { Fragment };
const wrap = (render) => (type, props, key) => {
  if (type === "img" && props.src)
    props = { ...props, src: asset(props.src), srcSet: undefined };
  if (type === "a" && props.href?.startsWith("/")) {
    const url = asset(props.href);
    if (url !== props.href)
      props = {
        ...props,
        href: url,
        download:
          props.download === true
            ? props.href.split("/").pop()
            : props.download,
      };
  }
  return render(type, props, key);
};
export const jsx = wrap(reactJsx),
  jsxs = wrap(reactJsxs);
