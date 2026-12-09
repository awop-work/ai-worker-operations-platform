# AWOP-10-02 実行Summary

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T15:09:29Z

## 実行結果

Staging VPSの配布先リンクと両サービスの稼働を確認し、Macに導入済みのRunnerの署名と実行ファイルを照合した。

| 対象 | 確認した配布版 | Protocolの固定先 |
| --- | --- | --- |
| Control Plane | `control-plane-7712161c38fd-46721da375bd8e4c`、ソース `7712161c38fddcaf1b32975502d95f97881ef38f` | `b597a4c9740b9072183f6d0a4fca5a33e1a1ea35` |
| Web | `web-b6fecf20b1d0-330ea16b43612fe8`、ソース `b6fecf20b1d0c97e2ab09b75b539b3750ceac30a` | `a716dbb4c07967feb1737922408bedfc794b4164` |
| Runner | Macに導入済みの `0.2.2`、darwin/arm64 | `b597a4c9740b9072183f6d0a4fca5a33e1a1ea35` |

## 検証

- Control Planeの配布IDは受入記録と一致し、配布元のCargo設定を照合した。Webは稼働中の配布IDからソースを引き、対象コミットの `package.json` と `package-lock.json` が同じProtocolを参照することを確認した。
- Runnerのアプリ内配布manifestで版とProtocol固定先を確認した。`cmp` で導入済みの実行ファイルと保存済み配布物が一致し、通常のmacOS環境で `codesign --verify --deep --strict` が成功した。制限付き環境ではmacOS標準バイナリも署名検証に失敗したため、その環境での結果を採用しなかった。
- Runnerのビルド元チェックアウトは、配布ファイル作成時のGit履歴で `3f7d6666217a3683dcd56419f53f4327308401bd` を指していた。マージ済み `6db0c39` との相違はCIとテストの4ファイル。配布manifest自体にはソースCommit、ビルド記録には当時の未コミット差分の有無が記録されていない。
- Protocolの2つの固定先を比較した。OpenAPIとJSON Schemaの変更はRunnerのFinalizer・Lease照会にあり、RustのBrowser側にはリポジトリ情報に含まれる秘密情報の検出変更がある。ソース差分の確認であり、この組み合わせでの全HTTP動作の検証は残る。

## Follow-up

- 配布物とビルド時のソースを直接結び付ける記録と、M0以降の全変更の配布先を照合する。
- 受付通知の復元後、Staging VPSと署名済みRunnerを使って残るG1の実機試験を行う。
