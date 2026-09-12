# 型と入力境界

TypeScript／TSXのData、状態、公開入力を設計・改修・レビューするときに使う。

1. `strict`を維持する。Browser、Runner、DB、Git、Provider等から来る値は`unknown`として実行時に検証し、narrowing後に利用する。Annotation・cast・non-null assertionだけで受理しない。
2. `any`、型assertion、non-null assertionが不可避ならLibrary境界へ局所化し、根拠がCodeから分かるようにする。型、validator、DB schemaは異なる保証を持つ。
3. 意味の違う状態はdiscriminated union等で区別する。Task／Execution／Gateの状態分岐は必要に応じて`never`で網羅性を確認し、未知値と失敗を成功経路へ流さない。
4. branded IDや高度な型は、IDの取り違えなど具体的な不具合を防ぐ場合に選ぶ。単純な値へ型の複雑さを追加しない。
5. Schema、Event、Status、Operationの型は正本のContractから参照・導出する。同じenum／unionをConsumerごとに手書きで複製しない。境界間DTOは`@awop/protocol`の公開entrypointを使う。
6. 関数・Moduleは責務、Data所有者、副作用、信頼境界で分ける。既存要件に不要なgeneric abstractionを作らない。構成の判断は[保守性Skill](../../readable-maintainable-code/SKILL.md)の関連箇所を使う。
7. 未公開内部Schema／APIの変更では不要になった型、caller、Test、fixture、文書を同時に整理する。公開Protocol・永続Dataの互換性／移行は契約に従い、不要な内部互換Layerの整理と混同しない。
8. 標準APIと既存依存で要件を簡潔・安全に満たせるか確認してから、新しいPackageを検討する。上流Skillや文書の推奨だけで追加しない。

検証には有効値だけでなく、不在、未知の状態、異なるID、検証後に変わる権限／状態など、変更した境界に対応する拒否条件を含める。型検査成功を認可や実行時安全性の証明としない。
