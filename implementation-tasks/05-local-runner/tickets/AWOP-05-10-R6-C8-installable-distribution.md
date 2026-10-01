# AWOP-05-10-R6-C8: 修正済み検証ScriptをRunner配布物へ含める

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C7（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

0.1.1の外部署名ScriptはC5〜C7修正で公証に成功したが、同梱dist/packaging/release.jsがC3時点の旧版で、installがその旧検証を呼び拒否する。今回の全修正を同梱した0.1.2をBuildする。0.1.1は既に短時間ローカル公開したため同Version実体を上書きしない。

## Write Scope

- `package.json`
- `package-lock.json`

## 制約

Versionを0.1.2へ上げて既存Build・配布Buildを実行するだけ。C3・C5〜C7の差分を保持し、製品動作変更・依存取得・Commit・Apple送信・Keychain・HOMEへのinstallは行わない。署名と実installはCoordinatorが担当。配布物内dist/packaging/release.jsにC5〜C7修正があることを確認する。既存16件の反復は不要。Build・配布検証・未登録statusを必要最小限で行う。

## 受け入れ条件

- [x] 0.1.2のSource・lockfile・Manifestが一致する
- [x] BuildされたBundleにC5〜C7の署名検証修正を含む
- [x] unsigned配布構造と未登録statusが成功し、checksum付きArtifactを引き渡す

## Handoff

既存Node Runtimeは仕様Repository隣local-artifacts/AWOP-05-10-F4-R1/unsigned/awop-runner-0.1.0/AWOP Runner.app/Contents/Resources/node。Artifactはignoredなnode_modules/.cacheの専用Directoryへ生成し、Coordinatorがlocal-artifacts/AWOP-05-10-R6-C8へ永続保存する。署名済み0.1.1のArtifactは保持する。Workerは型検査・Nativeを含むBuildを実施し、generated packaging Scriptを正しくBundleへ含める。

## Coordinator受入・永続引渡し

2026-10-02：差分はVersionの2ファイルだけ。Nativeを含むBuild、unsigned構造検証、配布CLI未登録status終了Code 0、checksum一致を確認。Bundleのrelease.jsにC5／C6／C7の修正があることをCoordinatorも確認。永続引渡し先は仕様Repository隣のlocal-artifacts/AWOP-05-10-R6-C8/unsigned。ZIP SHA-256は25929c99d592ad8137bc39168f5fc77af921043999f4f522f308060634cbc1e4。正式署名・公証・実installは親Gateへ継続。
