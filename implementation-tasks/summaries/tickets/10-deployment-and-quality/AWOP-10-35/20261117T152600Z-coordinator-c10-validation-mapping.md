# C10 Settings APIの現行検証対応

- Worker: coordinator
- Outcome: source and existing-test mapping checked; formal acceptance pending
- Execution Repository: web、protocol
- Updated At: 2026-11-17T15:26:00Z

## 確認

- 現行のSettings APIは共通Browser clientの失敗結果からstatusを読み、`REQUEST_FAILED`かつ403を拒否として扱う。Settings側に旧status Mapと追跡fetchはない。既定clientは各呼び出し時の`globalThis.fetch`を参照する。
- 現行`tests/project-settings/api.test.ts`には33件のテスト宣言がある。対象のテスト本文は、4つの初期GETと後続の管理権限2 GETの順序、Repository専用の1 GET、Settings／PROJECT_VIEWの403、管理権限の403、503・不正応答、既定fetchの差し替えを公開結果で検査する。CSRF、更新失敗、削除snapshotに関するテストも同ファイルにある。
- 現行のSettings logic 5テストとrender integration 37テストは、denied／unavailable／emptyの区別や画面側の失敗・retryなどを扱う。renderはNodeの模擬ハーネスであり、実サーバー認可ではない。
- これら3ファイルの生成済みテストは、既存の全nestedテスト53ファイルの収集対象に含まれる。その実行は701件成功、fail／skip／cancel／todoは0。Web入力 `8e2d1ebfdc111b6580d6d03f75668dfde08578f54fdd203f5efe80ee0c831172` とProtocol入力 `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` が、後日の現行照合でも一致した。
- 現行ファイルSHA-256: Settings API `4c92e15c1d7de07634dea665f8b2d585387b5748921f8bd98e927cf11945406d`、Browser client `6dfa4fc6d3f32293747a9542355c3cdccea538c504718efd62a6e558057fab78`、APIテスト `caf70ae514bacb4ad1b4daabc517bc510ac512a537e89b04879c3d08fd2b8faa`、logicテスト `ee60c753a13a98a7f7ed9f253257bf43033a107570515d89bc66a85eea7ea59f`、renderテスト `ccdaeddfbfd89114cc474bbcdab69db80e1b6fb24d64b7bbfe13a78f99536c96`。

## 留保

- 今回はテストの再実行ではなく既存の成功結果と対象ケースを照合した。模擬APIのブラウザ検証、本番Build、Lintは別の記録にあり、実サーバーを通したブラウザE2EやHosted CIの成功を示さない。
