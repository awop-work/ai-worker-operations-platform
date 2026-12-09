# AWOP-10-02-C0 Control Plane配布と切り戻しのRust限定

- Worker: Coordinator
- Attempt: 手動記録。中央 `68291e3` を基準とするG2統合候補
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-08T18:04:57Z

## 実行結果

Stagingと本番でControl Planeの受け付け、systemd起動、マイグレーション、切り戻しをRust版に揃えた。Node用の入口はWebの配布物だけを受け付ける。旧Control Plane配布物はSSH転送前か、転送先でサービスとDBを操作する前に拒否する。切り戻しでは成功したRust版の記録とDB互換性を照合する。既存の受付停止、排出、マイグレーション適用と再確認、公開ヘルスチェックを維持した。

## 変更Path

- `deployment/{staging,production}/` の配布・事前検査スクリプト、Control Plane用systemd unit、README
- `tools/awop-ops/src/recovery.rs`
- `scripts/deployment/` の配布回帰試験と `docs/migrations/rust/compatibility-matrix.md`

## 検証

- ローカルの配布通し試験73件が成功。両環境の旧Control Plane拒否、Rustの配布、受付排出、マイグレーション順序と中断、旧配布記録を候補にしない回復、Rust版の切り戻し、Webの配布を確認した。VPS処理にはテスト用のSSH・systemd・DB応答を使用した。
- systemd・Webの事前検査と成功記録・Rust検証順序の対象12件、Rustの先行配布記録検査1件、シェルの構文と差分検査が成功。旧Nodeを正常経路とする試験は対応済みのRust試験に統合し、旧配布物を拒否する検査を残した。
- 統合候補treeは `31ccec2715712a582b750e6f923970ba3b219378`。先行のビルド分岐、旧プローブと重複systemd設定の撤去候補と組み合わせた。

## Findings

- 現行RustとWebの配布に使う入力、既存マイグレーションSQL、配布記録の識別子を維持した。実StagingとGitHub Actionsでの候補検証は未実施。

## Follow-up

- Control PlaneとRunner本体に残る旧TypeScriptを、必要な検証と現行の呼び出し元を移行したうえで撤去する。
