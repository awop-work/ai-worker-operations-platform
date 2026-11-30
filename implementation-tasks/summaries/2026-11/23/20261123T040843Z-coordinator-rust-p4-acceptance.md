# Rust 移植 P4 Browser API 仕様の受入

固定版は Control Plane `26d9455`、Web `08b9f11`、公開契約の比較元は Protocol `11c5bc6`。Web の main と develop は同じ tree を参照している。

Browser 固有66操作を管理系36件と業務系30件にまとめた。共有のペアリング発行は Browser と Runner が同じ Path Item を参照する。Runner 30操作と合わせた固定版の96操作に過不足はなかった。OpenAPI は計画指定の 3.1.1 に統一した。

- Schema 35ファイル・438定義をローカルで解決し、Ajv と Rust jsonschema の検査を通過した。Browser、Runner、管理系、業務系の四つの生成型で厳格な TypeScript 検査を実施した。
- 既存の適合入力は共通31件、Runner 25件、Browser 22件。Operation Identity 専用4件も含め、固定版の契約とテストへの対応をマニフェストで検証した。Task の既存 CP 83テストと、固定 Web ソースから再生成した39テストが成功。各グループの追加照合と未実施の統合検証は、子の報告と補足規則に記録した。
- 既存 CP と Web の Runner 可用性や Human Gate のパース差、旧 Finalizer の結果と HTTP 200／409 の対応を補足規則へ記録した。実データでの認可、永続化、競合の検証は各製品の既存テストが所有する。

成果物は Protocol 作業ブランチの `openapi/`、`schemas/catalog.json`、`spec/contract-inventory.md`、`spec/rules/`、`conformance/v1/` に保存した。
