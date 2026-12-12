# AWOP-04-13-R1: 承認済みPlanのP5 Consumer補助

ペイン5の独立補助。利用者の「最低限の動作が保証できていればいい」という指示に従い、Plan生成指示、P5入力の受理・拒否・再送、Requester成果物の更新に限定した。R1全体の受入とTicket状態はCoordinatorが所有する。

## 修正と確認結果

- Runnerの`src/runtime/cli-adapters/approved-plan-context.ts`に、9項目の閉じた`plannedImpact`形状と、現在の認証済みMap・State・Evidenceだけを使う生成指示を追加した。表示名・説明・Pathから状態やIDを推定せず、不足時にAdmission準備完了を主張しない。
- 同じConsumerで、ImpactのRepositoryが承認済みContractに含まれ、EvidenceがContractとPlanの両方に引用されていることを検査する。P5公開parserのProject・State・形状検査を再利用し、独自のMap認可判定は追加していない。
- `tests/unit/approved-plan-runner.test.ts`に両Providerの正常Plan・Journal再送と、別Project・未承認Repository・Evidence欠落／未承認・不正Stateの拒否を追加した。`tests/fixtures/approved-plan-provider.ts`で実Provider入力の生成指示も確認する。

修正前に生成指示不足と未承認Repository／Evidenceの受理を3件で再現した。修正後の変更境界と既存Contract改変拒否は9 pass／0 fail／0 skip。対象Test・Fixtureと到達Sourceを含むNodeNextの独立compile、対象差分確認が成功した。Runnerにはlint設定がないためlintは追加していない。

## Requester成果物

RunnerのSession Worktreeに`dist/continuity-intake-p5-artifact`を保持する。既存の`dist/continuity-intake-context-artifact`は変更していない。

- `runtime`: 検証済み旧Requesterの155 moduleを元manifestへ全hash照合して複製し、今回compiledの`src/runtime/cli-adapters/approved-plan-context.js`だけを置換した。R3の編集中Sourceは取り込んでいない。
- `.test-dist/tests/fixtures/request-context-reader.js`: 旧helperと今回compileのbytes一致を確認し、同じ配置で保持した。
- `node_modules/@awop/protocol`: P5正規Artifactの63 fileを全hash・byte数照合して固定コピーした。live依存symlinkは使用していない。
- `.test-dist/tests/unit/approved-plan-runner.test.js`: 独立compile後、Source Importの参照先だけを保持`runtime`へ変換した。成果物の実公開import、両Providerの正常Plan・再送、既定Claudeの制限付き入力を3 pass／0 fail／0 skipで確認した。

`artifact-manifest.json`は全222 payload fileのhash・byte数、変更Sourceのhash、旧manifestのhash、P5 manifestのhash、合成方法を記録する。manifest SHA-256は`bd2f48bf77641450c3a2be1492cc874e0cba16ad80f7858237ab9b6f6605583c`。P5 manifest SHA-256は`2e51676a6c1b27868f376d0207654b8878223e2df2003035ff6b482c1ca60dfb`。

V1ではRequester runtimeとContext readerだけをこの成果物へ切り替える。Task runtimeの`dist/continuity-r1-impact-artifact`はそのまま使う。全Consumer受入まで成果物を保持する。

## 今回の保証と残る入力不足

保証したのは、根拠付きP5提案をProviderが返した場合の保持・公開parser検査・Contractへの結合・Journal再送である。実AI生成、CPの実DB Admission、Task作成からDONE、Production OSの成立は今回の証明に含まれない。

通常承認後のMap入力は未接続である。CPの`src/control-server/runner-transport/request-cli-conversation.ts`の`RequestCliContextResponse`と`context()`はRequest／Contract／会話／質問／Planを返すが、現在Mapや意味状態を返さない。Runnerの`parseApprovedPlanContext`もその承認済みContractのみを投影する。会話本文や任意adapterの`options.context`を現在Mapの正本へ昇格させていない。

既存CPの`request-intake-repository-maps.ts`はMap Version・Node・表示名・責務等を読めるが、意味`beforeState`の代用品にはできない。後続の最小案は、同じ認可済みContextへProject／Repository／MapRootの現在性・Map Version／Node・Restore Generation・実状態・許可済みEvidenceを正本から束ねること。`task-plan-workflow-impact.ts`の既存Admission照合を維持し、Runnerへ渡すContextにもRequest／Contract／Sessionとの対応を検査する。共有Context契約・CP query・Runner投影が必要な後続作業としてCoordinatorへ返す。新Map取得機構や架空Stateのfallbackは今回追加していない。

変更は指定の3 Source／Test Path、このReport、新Requester成果物だけ。Commit／Push、外部AI、配布・署名・公証、DB、Session操作は行っていない。
