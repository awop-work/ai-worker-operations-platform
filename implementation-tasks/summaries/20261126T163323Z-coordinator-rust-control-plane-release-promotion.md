# Rust Control Plane 配布物のビルドと昇格

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-11-26T16:33:23Z

## 実行結果

C10 の中央配布経路に Rust Control Plane を接続した。Staging は手動で Rust Control Plane を選択し、固定 Cargo 依存を取得してから Linux amd64 向けにオフラインでビルドする。Staging でマイグレーション確認と Health が成功したとき、アーカイブ、systemd unit、manifest、成功記録を保存する。Production は中央の main で成功した Staging run と attempt を照合し、そのアーカイブと unit を再利用する。

配布時は既存の `expand-compatible` を要求し、ソースの Migration 名と SHA-256 を照合する。Rust の `plan-local` が確認済みの計画と一致した場合にだけ保留分を適用し、起動後に `check-local` で履歴を確認する。適用結果が不明なときは停止し、切戻し時には直前の成功記録とその版の DB 照合を使う。旧 Control Plane と Web は従来の配布経路で扱える。Rust と旧版を選べるよう、Rust 用の入力を明示する方式を採った。

## 変更Path

- `.github/workflows/deploy-{staging,production}.yml`
- `deployment/{staging,production}/{remote-deploy.sh,remote-preflight.sh,README.md}`、`deployment/staging/deploy.sh`
- `scripts/deployment/{control-plane-rust-release.ts,clean-deploy.test.ts,production-workflow.test.ts}`

## 検証

- `npm run test:deployment` は 123 件成功。最終版の Rust 昇格テストを再実行し、計画変更拒否、適用失敗時の停止、Staging の成功記録の受信、失敗記録の拒否、Production 側の同一バイト列の利用を確認した。
- `npm run check:deployment`、Workflow YAML と Bash の構文、`git diff --check` が成功。実 Workflow のターゲット選択と昇格元検証を合成データで 12 ケース確認した。
- 既存 Linux amd64 アーカイブの独立した 2 出力は同一で、SHA-256 は `d478a45a52790e46b905189f36c60ac93d7a5decfa407883f25bcdfc0ce08b0a`。中央の梱包処理で実アーカイブを検査し、79 件の Migration を照合した。中央スクリプトの昇格試験では SSH、systemd、DB コマンドの境界を隔離した。

## Findings

昇格の[調査報告](20261126T160521Z-cp-rust-release-promotion-review-slot-1-attempt-01.md)を受け入れた。DB の[調査報告](20261126T160522Z-cp-rust-release-migration-review-slot-2-attempt-01.md)は Rust CLI との照合を欠いたため差し戻しとした。Coordinator は CLI のソースを読み、配布側から呼ぶ入口と結果を照合した。

Jev の修正要否は再評価後も閾値未満だった。判断の根拠は各評価時点の証拠とし、以下の確認を行った。次の確認先は Jev の提案を記載する。

| 対象 | Jev の修正要否 | 不足した証拠と確認結果 | Jev の次の確認先 |
| --- | --- | --- | --- |
| 昇格 1 | REQUIRED_FIX | 従来の両 Workflow は独立ビルド。同じ版を使う C10 の条件を確認し、Production の Rust 再ビルドを外した。 | REQUIREMENTS |
| 昇格 2 | REQUIRED_FIX | 従来の digest に成功記録との結び付きがなかった。Rust 梱包で照合し、異なる結果を拒否する試験に通過。 | REQUIREMENTS |
| 昇格 3 | REQUIRED_FIX | 従来の Production には成功した Staging run の入力がなかった。新しい判定を合成 Workflow データで確認。実 GitHub Actions の結果は未取得。 | IMPLEMENTATION |
| 昇格 4 | UNRESOLVED | 両環境の unit を比較し同じバイト列と確認。今回の昇格はアーカイブと unit の両方を固定する。追加の不足情報は特定できなかった。 | REQUIREMENTS |
| 昇格 5 | UNRESOLVED | 旧 unit の Node 選択が残るため、Rust 配布での binary 必須条件が必要だった。両環境の配布時に検査する。 | REQUIREMENTS |
| 昇格 6 | REQUIRED_FIX | 旧配布の Prisma 依存が Rust 受け入れを妨げていた。Rust の DB CLI 呼び出しを確認した。 | IMPLEMENTATION |
| 昇格 7 | UNRESOLVED | ローカルで昇格と失敗時の停止を確認。実 VPS と GitHub Actions を使う昇格の結果は未取得。 | VERIFICATION |
| DB 1 | UNRESOLVED | 報告に Rust CLI の事実がなく、既存履歴の照合とソースの SHA-256 を CLI と配布コードで確認。 | IMPLEMENTATION |
| DB 2 | UNRESOLVED | 報告に Rust CLI の終了状態がなく、構造化 plan の照合と適用後 check の実行を確認。 | IMPLEMENTATION |
| DB 3 | UNRESOLVED | 報告に Rust の適用失敗時の扱いがなく、中央配布の異常系で切り替え前に停止することを確認。 | IMPLEMENTATION |
| DB 4 | FOLLOW_UP | 従来の事前・事後 DB 照合を残し、直前版が Rust の場合の入口を追加。実環境での切戻し結果は未取得。 | IMPLEMENTATION |
| DB 5 | UNRESOLVED | 元の報告には実行結果がなかった。中央配布の隔離試験と、先行した実 PostgreSQL の履歴照合の証拠を確認。 | IMPLEMENTATION |
| DB 6 | FOLLOW_UP | 合成 PostgreSQL の空 DB に 79 件を適用した。実環境の履歴と Application を使う確認は G1 に残る。 | REQUIREMENTS |

## Follow-up

C10 の中央配布実装と隔離検証は完了。実 GitHub Actions と VPS を使う検証、G1 の Web・Runner との切替・切戻しは未実施。現行 API カタログの部分対応 13 操作、および C8 の通常添付の全有効参照と解除時刻を確認する手段は全体完了の判定に残る。
