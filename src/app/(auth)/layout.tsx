import { Package } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-auth">
      <div className="w-full max-w-md px-4">
        {/* Brand centered above the form */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary">
            <Package className="size-6 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-bold">StockGrid</h1>
        </div>
        {children}
      </div>
    </div>
  );
}
