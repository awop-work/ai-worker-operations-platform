# control-generation-fence-outcome-review-20261107 実行Summary

- Task: control-generation-fence-outcome-review-20261107
- Worker: slot-1
- Attempt: 3ae97f02-162b-484b-b6a1-2ecee2035825
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T23:10:10.443Z

## 実行結果

Generation Fence の分類と rollback を維持するには、検査結果とトランザクション外へのエラー伝播を分ける必要があります。安全な変更方針は示せますが、既存の error.code／識別子の観測可能性をどの公開境界まで維持する必要があるかは、指定された読取範囲だけでは確定できません。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Ticket、Summary を読み取り検索: 実施。テスト、DB 操作、ブラウザ、外部サービス接続は実行していません。

## Findings

- 報告（未検証）: 観測事実: src/control-server/persistence/generation-fence.ts は入力と DB の世代を検査し、不正値、現行行の欠落、不一致を同じ GenerationFenceError にします。DB 読取自体の例外は別の例外として伝播します。withGenerationFence は検査後だけ操作を呼びます。createGenerationFenceError と isGenerationFenceError は src/shared/error-family.ts の WeakSet による発行元の同一性を使います。同共有ファイルは他の error family も使用するため削除対象ではありません。
- 報告（未検証）: 観測事実: conflict-decision-repository.ts、human-gate-decision-repository.ts、human-gate-resubmission-repository.ts、map-change-set-apply-repository.ts と task-assignment/queue/queue-repository.ts は Fence Error を再送出し、それ以外をそれぞれ store unavailable、version conflict または queue invariant へ分類します。repository-ownership/repository-ownership-repository.ts:563 は Fence Error を専用の GENERATION_REJECTED に変換し、競合と unavailable を区別します。
- 報告（未検証）: 観測事実: conflict/conflict-decision-application.ts:1306 は Fence Error だけを世代拒否の application result に変換し、無関係な例外を再送出します。authorization/role-permission-mutation.ts:730、844 は transaction conflict を version conflict とし、その他を invariant にします。membership-repository.ts、project-repository.ts、task-plan-workflow-admission.ts は検査失敗を呼出元へ伝播させます。queue-repository-operations.ts:654 は admission lock 後にも再検査します。advanceRestoreGeneration は同じ解析・読取処理を使用しますが、失敗を既存の固定メッセージの組み込み Error に変換します。
- 報告（未検証）: 提案: 世代検査を accepted／rejected の明示的な内部 outcome にし、入力の解析失敗、欠落行、不一致だけを rejected とします。DB 例外は outcome に変換せず送出します。各呼出箇所は信頼できる検査から直接返った outcome だけを分岐し、所有権の専用分類や conflict application の拒否結果をその場で選びます。入力オブジェクトの status、例外の message／code、外部から渡された値を根拠に分類しません。
- 報告（未検証）: 提案: transaction 内で rejected を検出したら、その callback から通常 return せず組み込み Error を throw します。分類が transaction 外で必要な場合は、各 transaction の呼出し側が事前に作成した非公開の Error インスタンスを callback 内で throw し、外側で参照同一性を確認した後に既存の境界分類へ変換します。これにより先行 mutation は rollback され、同じ文言や code を持つ偽の入力や無関係な例外は一致しません。入れ子や既存の transaction を受け取る関数では、同じ信頼済みの中断手段を transaction 所有者まで明示的に伝播する設計が必要です。単に rejected outcome を callback から返すと、それ以前の更新が commit され得ます。
- 報告（未検証）: 未解決: 現在の GenerationFenceError は name、code、発行元識別を観測可能にしており、tests/unit/generation-fence.test.ts、membership-repository.test.ts、awop-07-03-conflict-decision.test.ts と対象 integration test が識別を検証しています。装飾なしの Error では同じ code と isGenerationFenceError の契約をそのまま維持できません。指定範囲外の利用者や公開契約の確認なしに、この観測可能性を削除して安全と断定できません。
- 報告（未検証）: 最小の整合した実装範囲は generation-fence.ts、上記の直接呼出元と分類箇所、影響する unit／対象 integration test です。withGenerationFence の扱いと、transaction を外部から受け取る API の中断伝播も同時に整理する必要があります。無関係な error family や schema の変更は不要です。
- 報告（未検証）: 必要な検証: 有効・旧・未来・不正・欠落・安全整数境界、操作未実行、DB 例外の伝播、偽装した同一 message／code の例外、各 repository の既存分類、conflict application の拒否結果、queue 再検査、advance の固定 Error を対象 unit で確認します。専用実 DB では先行書込み後に実際の Fence 拒否を transaction 外へ送出し、先行書込みと対象 mutation がともに rollback されることを確認します。既存 integration test は Fence 例外を transaction 内で捕捉し、別の Error で rollback しているため、この経路自体の証明にはなりません。
- 報告（未検証）: 要件と検証の区別: requirements/10-deployment-and-quality.md:124 と対象 Ticket は共通世代と旧 Result／Event／Artifact／Git 報告の拒否を要求します。指定 Summary の既存 DB 検証は advance の制約違反などの証拠であり、今回提案する Fence 中断の証拠ではありません。ユーザー指定の grouped final browser validation は別の最終検証であり、この読取専用レビューでは実施していません。

## Follow-up

- GenerationFenceError の既存 name／code／識別子を利用する公開境界と、代替分類への移行可否を確認してください。特に指定読取範囲外の利用者を確認するには、その範囲の調査許可が必要です。
