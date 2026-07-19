import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";

import type { PropsWithChildren } from "react";

type BaseScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  scroll?: boolean;
}>;

export function BaseScreen({ children, title, subtitle, scroll }: BaseScreenProps) {
  return (
    <Screen scroll={scroll}>
      <AppHeader title={title} subtitle={subtitle} />
      {children}
    </Screen>
  );
}
