# AWOP-05-10-R6-C6: 署名属性なしのHost検証を修正する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C5（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

C5の実Profile読取は成功した。実署名後のreadCodeSignature(runnerHost)が空のentitlements stdoutをparsePlistへ渡しplutilで失敗する。同梱Hostは属性なしが正常で、additionalSignaturesはDeveloper IDとTeamを検証する契約。署名済みHostの空属性だけを正常に扱う。

## Write Scope

- `packaging/release.ts`
- `tests/unit/runner-release-entrypoint.test.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`

## 制約

空出力だけ空属性として扱い、不正な非空plistは拒否する。app／Bridgeの必須属性とDeveloper ID・Teamの検証は維持。既存C3／C5差分を保持し、修正は読取境界だけ。依存追加、製品動作変更、Apple送信、Keychain読取、実署名、Commitは行わない。Coordinatorが署名・公証を継続する。

## 受け入れ条件

- [x] 属性なしの署名済みHostを解析でき、不正な非空属性は拒否する
- [x] app／Bridgeの必須属性と署名Identity検証を維持する
- [x] 型検査・境界の最小検証・diff checkに成功し、署名Script生成物を更新する

## Handoff

生成済み0.1.1への署名は進んだが、署名検証で停止しApple提出は未実施。C5で成功した15件全体の反復は不要。今回境界を最小限で検証する。既存.test-dist/packaging/release.jsをCoordinatorが使用するため、test:compileを更新する。

## Coordinator受入

2026-10-02：空の署名属性だけを空オブジェクトに変換する差分を確認。非空の解析と既存Identity／app・Bridge必須属性検証は維持。型検査、対象16件、生成Script更新、diff check成功を確認。親の実署名・公証へ継続する。
