# review-rust-operational-docs-runner-20261209 実行Summary

- Task: review-rust-operational-docs-runner-20261209
- Worker: slot-2
- Attempt: df614c5e-b8d3-4764-aec8-45b8d301377b
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-09T06:26:48.279Z

## 実行結果

現行ソースの基準はローカル Git オブジェクト 9493804fc218cf3b1e61a86e9d2beb75ddbb7c95。作業ツリーの README と docs/dev の既存差分も比較し、現行案内との不一致を4件確認した。文書の旧 Artifact 検証記録は当時の記録として扱い、現行の配布・公開状況は推測していない。

## 変更Path

- なし

## 検証

- git rev-parse 9493804; git diff 9493804 -- README.md docs/dev; git show 9493804:<対象>: 読み取り専用で文書と指定 Git オブジェクトのソースを照合。Git は sandbox 内の一時キャッシュ作成について警告したが、対象オブジェクトと差分を取得できた。

## Findings

- 報告（未検証）: 現行 Source Version の誤記: 作業ツリーの docs/dev/runner-distribution.md:5 は現行を 0.1.6 とするが、9493804 の package.json:3 は 0.2.8。Release workflow は入力 Version と package・Cargo Version の一致を要求する（.github/workflows/runner-release.yml の Validate Runner package）。利用者や運用担当が旧版を現行と誤認する。修正候補は現行 Source Version を 0.2.8 に更新し、同文書:7、26 の 0.1.6 に関する記述は当時の記録と明示すること。0.2.8 の公開・署名状況は未確認。
- 報告（未検証）: 手動更新時の state migration と順序: docs/dev/runner-distribution.md:104-111 は停止後に展開し、state を migration してから切り替える手順を案内する。9493804 の crates/awop-runner/src/installation/update.rs:64-65、111-125、145-155 は互換 v1/v2 state を移行せず、新版を staging してから旧 Runner を停止し、切り替えて起動する。手動 migration を実施すべきだと誤認させ、状態を不必要に操作するおそれがある。修正候補は互換 state を保持することと実装の staging・停止・切替順を記載し、失敗時は実状態を確認する案内に揃えること。
- 報告（未検証）: Integration Test の収集範囲: 作業ツリーの README.md:46 は tests/integration 直下と1階層下を収集すると記載するが、9493804 の package.json:23 の test:integration:compiled は .test-dist/tests/integration/*.test.js のみを指定する。下位ディレクトリのテストが CI で実行されると誤認し、未検証を見落としうる。修正候補は記述を直下のみへ訂正すること。CI の zero-skip 判定自体は .github/workflows/ci.yml の Test macOS integration boundaries にある。
- 報告（未検証）: 存在しない Metadata verifier への参照: 作業ツリーの docs/dev/runner-distribution.md:75 は distribution/verifier.ts に公開 Metadata verifier があると記載するが、9493804 の Git tree に distribution ディレクトリはない。運用担当が存在しない実装を検証根拠として探すおそれがある。修正候補はその参照を除去し、公開 Metadata の実際の検証責任と手順が確認できるまで未確認と記載すること。Bundle・DMG の Rust 検証と、配布通知や公開 Metadata の検証は別の事項として扱う。

## Follow-up

- 署名済み実 Artifact、公開 URL・Metadata、Release Gate の実施状況、実機での導入・起動は依頼範囲外のため未確認。
- DMG の bin とルート manifest は 9493804 の xtask/src/dmg.rs:268-278 で hidden にされる。README.md:81-101 の図は内容物の構造として整合するが、Finder 上の表示を説明する場合は非表示である旨を補足できる。
- 同梱 Node.js は TypeScript 解析器用であることを README.md:50 で確認した。配布版 Runner 本体は Rust であり、分析・Web に関わる Node.js の用途を廃止対象とは判断していない。
