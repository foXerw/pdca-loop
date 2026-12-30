const questions = [
  ['wentWell', '顺利的地方', '本期哪些事推进顺利？'],
  ['blocked', '卡住的地方', '遇到哪些困难？原因是什么？'],
  ['adjustments', '下期调整', '下个周期打算怎么做？'],
] as const;

export type Reflection = { wentWell: string; blocked: string; adjustments: string };

export function ReflectionFields({ values }: { values?: Reflection }) {
  return questions.map(([key, label, placeholder]) => (
    <label key={key} className="field">{label}
      <textarea name={key} rows={3} placeholder={placeholder} defaultValue={values?.[key]} />
    </label>
  ));
}
