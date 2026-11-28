export type TitleProps = {
  title: string;
  subtitle: string;
};

export function Title({ title, subtitle }: TitleProps) {
  return (
    <div className="mb-8">
      <h1 className="text-foreground mb-3 text-3xl font-bold tracking-tight">
        {title}
      </h1>

      <p className="text-muted-foreground text-[15px] leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
