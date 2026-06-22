declare global {
  interface HttpResponse {
    data: any;
    message: string;
  }
  namespace JSX {
    interface IntrinsicElements {
      loading: React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        // custom props
      };
    }
  }
}

export {};
