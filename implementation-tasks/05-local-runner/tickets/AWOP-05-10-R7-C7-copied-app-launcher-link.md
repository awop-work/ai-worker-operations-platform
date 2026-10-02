# AWOP-05-10-R7-C7: コピーしたAppの内部install修正

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 親：AWOP-05-10-R7
- 優先度：P1
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R7-C0、AWOP-05-10-R7-C3（DONE）
- 見積もり：0.25人日

## 目的・確認済み原因

Coordinatorが署名・公証済みDMGからコピーした0.1.6 Appで内部installを隔離HOMEへ実行し、exit1／未導入を確認した。prepareRunnerAppDistributionは生成したbin/awop-runnerの相対リンク先に `..` を含まず、binの下から存在しないAppを参照している。既存createSignedHostLauncherのlauncherTarget()を再利用し同一構成にする。署名・公証検査のGateは緩和しない。

## Write Scope

- `packaging/release.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`
- `package.json`
- `package-lock.json`

## 受け入れ条件

- [x] 再構成したbin linkが実際のApp内Hostへrealpathで解決し既存Gateへ渡る
- [x] 既存 copied App fixtureのassertを最小限強化し、同じ問題を検出する（新Test file/巨大mock不要）
- [x] 修正版Versionを0.1.7へ更新しBuildする。署名・公証はCoordinatorが実施
- [x] 対象Unit/型検査/差分確認の結果と実機install再確認の入力を引き渡す

## 制約

このリンク不具合だけを修正し、service/Codex/認証の仕様を変えない。Source統合・Apple送信・実HOME操作・Git操作はWorkerが行わない。依存取得不要。成功済み全体Testを再実行しない。

## Coordinator受入Evidence

実差分は既存launcher helperの再利用、既存fixtureのrealpath検査、Version 0.1.7に限定。修正前ENOENT、修正後Unit 9/9、型検査、Native Buildが成功。Coordinatorが0.1.7を署名・Apple公証し、通常HOMEで再構成配布物の実署名検査を確認。実体とchecksumは親のrelease-0.1.7永続引渡し先に保持。隔離HOMEでの登録・Session確認はC6と親の統合Gateで継続し、この子のSource修正とArtifact引渡しは受入。
