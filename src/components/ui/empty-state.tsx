import React from "react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="py-12 text-center flex flex-col items-center">
        {icon && (
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded border border-line bg-canvas text-muted">
            {icon}
          </div>
        )}
        <h3 className="font-serif text-base font-semibold text-navy">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
        {action && <div className="mt-5">{action}</div>}
      </CardContent>
    </Card>
  );
}
