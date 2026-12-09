# AWOP-10-02-C1 Rustの旧アプリ互換検証

- Worker: `coordinator`
- Attempt: 旧アプリと移行後スキーマの実DB結合
- Outcome: `completed`
- Execution Repository: `spec`、`control-plane`
- Updated At: 2026-12-08T03:11:22Z

## 実行結果

中央のRust運用CLI `awop-ops verify-application` から、旧Control Plane `372812c` のアプリケーション検査を移行先 `826c298` のスキーマに対して実行した。対象のAnalysis Binding書き込み1件が成功し、移行先が `runner_delegation_state=PENDING` を設定した。スキップは0件だった。

## 変更Path

- `docs/migrations/rust/feature-inventory.md`
- プローブ本体と製品コードは変更なし。計測補助と診断ログは共通基盤に保存した。

## 検証

- 既存ローカルPostgreSQLに今回だけのDBとロールを作成し、外部への通信を遮断した状態でRust CLIを実行した。旧アプリの試験コードを固定コミットから展開し、Prisma Client生成、TypeScriptコンパイル、import書換え、既存DBテストまで通過した。
- CLIの終了コードは0。成功表示はテストの成功とCLIの一時ソース領域の片付け後に限って出る。検証前後のスキーマ件数は同じで、今回のDBとロールを削除した。
- 外側の計測補助では、共通の一時ディレクトリ全体が空になったかを検査した。この検査だけが失敗し、補助の終了コードは1となった。外側の一時ディレクトリは終了時に片付けた。残った項目の種類は記録していない。

## Findings

- これは固定された旧アプリの1ケースに対する互換性の実測。旧プローブの途中失敗にはRust回帰の結果を使う。[Rustの回帰試験](./20261208T025454Z-coordinator-rust-probe-coverage.md)

## Follow-up

- 旧プローブを参照するTS試験を整理する際に、Rust回帰、今回の結合、CIに残す配布契約を照合する。既存実装の撤去はG1の受け入れ後。
