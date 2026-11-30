# Rust移植 P3 Runner契約

- 対象は Protocol の移植ブランチ `codex/rust-protocol-contracts`。確認元は CP `26d9455`、Runner `84ab9b8`、旧 Protocol 公開ソース `11c5bc6`。
- 登録・セッション9、初期解析・Map 3、Task 5、会話7、Finalizer・取消し6の各グループと、30操作の親 OpenAPI を受入済み。共有ペアリングの Path Item は Runner セッション側に一つ置いた。
- 固定 CP の操作一覧と双方向に照合し、30操作の欠落・余分・操作 ID の重複は0。ローカル参照だけで型を2回生成し、型検査の合格と生成差分0を確認した。共通・Runner の Rust JSON Schema 219定義も解決できた。
- 固定旧 Protocol の有効な会話入出力138件と Task 入出力49件を、既存テストから取り出して構造を比較した。差分は0。既存の会話83件、Task 99件、Finalizer・取消し90件のテストが通った。各テスト集合には重複がある。
- Planned Task Impact の再帰型は元スキーマを維持し、型生成時のエイリアスが必要なことを例外台帳へ記録した。生成器への恒久組み込みは P5。Browser からのペアリング参照と共有 catalog は P4。
- 実DB・認可・OS上の実行検証は、移植計画の CP・Runner 所有工程に対応付けた。作業はローカル差分。
