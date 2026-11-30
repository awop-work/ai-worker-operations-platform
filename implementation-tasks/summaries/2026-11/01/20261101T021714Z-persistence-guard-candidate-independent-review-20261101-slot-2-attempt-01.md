# persistence-guard-candidate-independent-review-20261101 実行Summary

- Task: persistence-guard-candidate-independent-review-20261101
- Worker: slot-2
- Attempt: 0748cbc3-2752-470f-8ff3-a643b6ea7d45
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:17:14.049Z

## 実行結果

候補の52ガードと26ファイルを静的に照合した範囲では、動作またはセキュリティの退行は確認できなかった。同一フィールドの判断が分割された箇所と、先行レビューの候補外に残る整理対象がある。既存テストの網羅的な照合と実行は行っていないため、レビュー結果は部分的とする。

## 変更Path

- なし

## 検証

- 候補manifest、patch、現行sourceおよび候補fileのSHA-256照合: manifestとpatchは指定ハッシュに一致。26ファイルすべての現行sourceはbefore、候補fileはafterのハッシュに一致し、manifest上のガード数は52。
- 候補patch、指定された3件のreview report、関連requirementsと一部既存testを読み取り: 条件順、短絡、プロパティ・getter・parserの評価位置、失敗結果を静的に比較した。テスト、DB、ネットワークは契約に従い実行していない。

## Findings

- 報告（未検証）: 観察: 52ガードの差分は、同じOR条件を左から順に早期終了する形への分割であり、確認した差分に条件の削除、順序変更、return・throwの変更はない。例えば src/control-server/persistence/clarifying-question-repository.ts:960 のreplay照合ではJSON.stringifyは先行比較が一致した場合だけ評価され、src/control-server/persistence/runner-registration.ts:212 のgeneration parserも先行照合の後に評価される。静的比較は実行時検証の代替ではない。
- 報告（未検証）: 観察: src/control-server/persistence/human-gate-resubmission-repository.ts:584 のmembershipとpermissionの再確認、および src/control-server/persistence/remote-cancel-handoff-repository.ts:619 のstale result照合は、それぞれ元のtransaction内と同じ位置に残る。認可やstale判定の削除、DB read・mutationの移動は候補差分にはない。これは競合時の動作やrollbackを実DBで検証したという意味ではない。
- 報告（未検証）: 保守性の提案: src/control-server/persistence/clarifying-question-repository.ts:1085 のrequestVersionのundefined確認と値の一致は同一フィールドの一連の規則だが、候補では別ガードになっている。src/control-server/persistence/map-change-set-draft.ts:599 の同一mapVersionIdに対する二つの照合も分割されている。前者は同一フィールドの絞り込みとしてまとめる案を検討できる。後者は二つの別の期待値との照合であり、分離する利点との比較が必要。いずれも同じプロパティの読取回数と短絡順を維持すること。これは確認済みの動作不具合ではない。
- 報告（未検証）: 保守性の提案: src/control-server/persistence/runner-cli-availability-repository.ts:311 ではheartbeatAgeMsはheartbeatから導出されるが、候補は両者のnull判定を別ガードにしている。先行報告28d924abの同一値のnarrowingとして扱う提案と異なるため、両条件を保ったまま近接させる案を検討できる。現行コードではheartbeatAgeMsの算出自体がガードより前であり、その評価位置は変えない。
- 報告（未検証）: 候補外の具体例: src/control-server/persistence/remote-cancel-handoff-support.ts:523 のsnapshotとbinding、src/control-server/persistence/remote-cancel-handoff-repository.ts:624 のactionとsequence、:625 のpayloadとdispatch attempt、:626 のrunnerとsessionは、先行報告28d924abで挙げられた独立判断として残る。src/control-server/persistence/cancel-terminal-application-repository.ts:416 のrevert側必須フィールド、src/control-server/persistence/map-change-approval-reader.ts:657 のapprover IDとrole、src/control-server/persistence/workflow-evidence-repository.ts:334 のevidenceKindとsourceKindも候補外。これらは保守性上の整理候補であり、未分割自体を認可・整合性欠陥とは判断していない。
- 報告（未検証）: 先行報告の候補外には、task-plan-repository-storage.ts、project-list-read-model.ts、human-gate-read-repository.ts、task-comment-repository.ts、project-map-read-model-repository.ts、pairing-code-store.ts、artifact-repository.tsなどもある。3件の先行報告はいずれもpartialであり、全ownerの短い混合条件や既存テストを網羅した台帳ではない。
- 報告（未検証）: 要件上、requirements/10-deployment-and-quality.md:97、:110、:124 はProject分離、失効・古い結果の拒否、再送の重複防止とrestore generationを要求する。requirements/07-conflict-and-gates.md:323 は無効化Executionからの更新拒否を要求する。これらの保証は条件の見た目の整理だけでは証明できない。
- 報告（未検証）: テストの観察: tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:317 は古いdispatch attemptへの409、正常結果と重複結果への204を検査する。ただし同test:238は環境条件でskipされ得る。今回、その実行結果や他の各ガードについての既存assertionの十分性は確認していない。

## Follow-up

- 候補を適用する場合は、同一フィールドのグループ化方針を確認し、残された先行レビュー項目を対象範囲として別途判断する。
- 適用後、既存の対象テストと必須CI条件を照合し、必要に応じて専用DBで権限失効、stale・replay、競合とrollbackを確認する。getter評価順や複数条件が不正な場合の優先順位は、既存の安全網が不足する場合に限って検証を補う。
