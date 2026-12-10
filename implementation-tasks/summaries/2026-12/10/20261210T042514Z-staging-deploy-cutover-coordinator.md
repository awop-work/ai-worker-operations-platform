# WebとControl PlaneのStaging配布元をawop-opsへ切り替え

- Worker: Coordinator
- Outcome: completed
- Updated At: 2026-12-10T04:25:14Z

## マージと配布結果

WebとControl Planeの配布通知先を非公開の `awop-work/awop-ops` に変更した。どちらも `develop` へのPRマージで通知が起動し、配布ジョブが使用したコミットとマージコミットが一致した。

| 対象 | developへのPR | マージコミット | 通知 | Staging配布 |
|---|---|---|---|---|
| Web | [#62](https://github.com/awop-work/awop-web/pull/62) | `b96ad14` | [成功](https://github.com/awop-work/awop-web/actions/runs/48468358567) | [成功](https://github.com/awop-work/awop-ops/actions/runs/48468376682) |
| Control Plane | [#193](https://github.com/awop-work/awop-control-plane/pull/193) | `d66cb8a` | [成功](https://github.com/awop-work/awop-control-plane/actions/runs/48470033924) | [成功](https://github.com/awop-work/awop-ops/actions/runs/48470052506) |

両方の配布で事前確認、ビルド、配布後のヘルスチェックが通り、各リリースIDに対象コミットの短縮SHAが含まれることを確認した。両リポジトリの日常利用の作業ツリーをマージ後の `develop` に早送りした。マージ前後とも、日常利用とPR用の計4作業ツリーにステージ済み・未ステージ・未追跡の差分はなかった。

本番への切り替えは別作業。両方の `main` 向けPRはドラフトの状態にある。[Web #63](https://github.com/awop-work/awop-web/pull/63)・[Control Plane #194](https://github.com/awop-work/awop-control-plane/pull/194)
