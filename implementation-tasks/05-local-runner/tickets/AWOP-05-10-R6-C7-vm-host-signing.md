# AWOP-05-10-R6-C7: VM Task Hostの署名漏れを修正する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C6（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

修正版0.1.1をApple公証へ提出できたがInvalid。Appleの指摘は同梱vm-task-hostのDeveloper ID証明書・secure timestamp・hardened runtime不足だけ。既存署名Scriptがrunner-hostだけを署名しているため、vm-task-hostも既存の署名・検証対象へ含める。

## Write Scope

- `packaging/release.ts`
- `tests/unit/runner-release-entrypoint.test.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`

## 制約

同梱vm-task-hostの署名・検証だけ追加する。既存app／Bridge・Node・Hostの署名とIdentity検証を維持。既存C3・C5・C6差分を保持する。製品動作・VM権限・一般Taskの安全境界を変更しない。署名にVM Hostが必要なentitlementがあるか既存配布契約・既存Build入力から確認し、推測で新たな権限を付けない。WorkerはApple送信・Keychain・実署名・Commitを行わない。Coordinatorが同じArtifactを再署名・再提出する。

## 受け入れ条件

- [x] vm-task-hostもDeveloper ID・timestamp・hardened runtimeを使う署名・検証対象になる
- [x] 既存Identity・配布構造・署名属性の検証を維持する
- [x] 型検査・対象境界の最小検証・diff checkに成功し、.test-distの署名Scriptを更新する

## Handoff

Apple提出ID 0c452a8d-b435-4d6a-af60-f1b547616bdbの指摘3件はいずれもvm-task-host。実署名と公証送信は利用者承認済み。unsigned Build全体の再作成や成功済み全テストの繰り返しは不要。

## Coordinator受入

2026-10-02：署名loop・署名済み配布検証にvm-task-hostを含める差分2ファイルを確認。Developer ID・timestamp・hardened runtimeの既存flagsを使用。既存Build／SourceにVM固有entitlementの指定がなく、追加権限は付けていない。型検査・対象16件・生成Script更新・diff check成功を確認。実署名とApple再提出は親Gateへ継続する。
