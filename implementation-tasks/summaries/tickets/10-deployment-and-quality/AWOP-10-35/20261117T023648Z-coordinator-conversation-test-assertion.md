# 会話配送テストのエラー判定

- Worker: coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-17T02:36:48Z

## 変更理由と内容

- 現行SourceのCritical DB対象21ファイルを専用PostgreSQL 16で実行したところ、107件中106件が成功し、会話配送テスト1件が失敗した。旧形式のエラーの `code` 属性を期待していたが、現行のRequest Plan Controlは組み込み `Error` と既存の判定関数を使っている。
- 既存の判定関数を使って同じ `REQUEST_PLAN_CONTROL_STALE` を検査するよう、該当テストのimportとassertionを変更した。製品コードやエラーの動作は変更していない。

## 検証

- 修正案を現行Control Plane／Protocolの隔離コピーに適用し、所有する移行済みPostgreSQL 16で会話配送5件が成功、fail／skip 0、共有TAP guard成功。変更対象のstrict型検査、Lint、diff checkも成功した。
- 検証した修正案と反映後のテストファイルのSHA-256は `5d33be75d9cea3d50b77836ef071537201254358c371fc50f281fca1ea64f0f2` で一致した。既存の作業差分は保持した。
- 21ファイルの実行では、残る1ファイルはテスト内でGit commitを作るため実行していない。これを全22ファイルの成功とは扱わない。

## 残る作業

- 修正後の21ファイルをまとめて再検証し、既存タスクの受入根拠に反映する。Hosted CIの測定・実行はこの検証に含めない。
