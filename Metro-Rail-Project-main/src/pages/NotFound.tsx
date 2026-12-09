import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";

const NotFound = () => (
  <Layout>
    <div className="metro-page">
      <section className="mx-auto max-w-xl rounded-[28px] border bg-card px-6 py-16 text-center">
        <h1 className="metro-page-title">Page not found</h1>
        <p className="mx-auto mt-3 max-w-xs text-muted-foreground">
          Check the address or head back to the Metro homepage.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Back to home</Link>
        </Button>
      </section>
    </div>
  </Layout>
);

export default NotFound;
