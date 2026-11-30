# supervisor-concurrency-review-20261103 実行Summary

- Task: supervisor-concurrency-review-20261103
- Worker: slot-2
- Attempt: 7892760a-8203-4ada-bb25-be2c992fc566
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:14:40.189Z

## 実行結果

現行差分をGit HEADと比較した。Resultの並行受入には認可・異内容拒否を迂回する既存の不具合があり、Commandの送信中Replayにも送信失敗を成功として返す既存の不具合がある。payload順序の修正は後者のReplay経路を正常なdigestで到達可能にする。ファイル変更とテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 読み取り専用のgit diff、rg、対象ソース・要件の確認: 完了。Git HEADをpre-attempt snapshotとして現行差分と比較した。
- テスト実行: タスク契約により禁止されているため未実施。

## Findings

- 報告（未検証）: 【要修正・Result並行受入】[requester-runner-supervisor-result-ingress.ts](../../[local path omitted] Promiseを共有する。Aが再認可や保存を待つ間に、同じoperationIdの異なるBが来ると、B自身のdigest、expected command、現在の認可・世代を検査せずAのACCEPTEDとAのresultを返す。同一Resultでも2呼出しともACCEPTEDとなる。Aの認可確認後に失効してBが到着した場合もBは再認可されない。これは[AWOP-03-02](../../[local path omitted] HEADにも同じ処理があり、本attemptによる新規回帰ではない。
- 報告（未検証）: 【要修正・送信中Replay】[requester-runner-supervisor-dispatch.ts](../../[local path omitted]
- 報告（未検証）: 【順次処理と再起動】通常のResultはCommandと世代を照合し、再認可とResult digest検証後、同一ResultをREPLAY、同一operationの異内容を共通validatorで拒否する。[operation-identity.ts](../../[local path omitted] unknownとなる。永続的な復元や配送については、指定された範囲からは確認できない。
- 報告（未検証）: 【修正前のCommand】修正前はdispatchがcommandKind先頭のpayloadをhashする一方、Command生成・parseはcontext先頭に並べていた。旧プロセスから実際に送られたCommandは、受信側がそのpayloadを共通validatorで再hashするとdigest不一致になる。[transport-session.ts](../../[local path omitted]
- 報告（未検証）: 【sender wiring】[requester-runner-supervisor.ts](../../[local path omitted] factoryもoptionsを転送する。指定範囲内でデフォルトの実配送senderは確認できず、送信中の問題はsenderを注入した場合に成立する。
- 報告（未検証）: 【最小修正案】Resultはoperation単位で順番待ちさせ、先行処理の完了後に各入力を改めて再認可・世代・digest・既存Resultと照合する。先行の結果Promiseをそのまま返さない。Commandは同一operationの保留中送信を追跡し、後続に先行送信失敗を成功として返さないようにする。後続の認可、payload・世代検証を維持し、送信失敗の配送成否が不明な場合の無条件再送は導入しない。
- 報告（未検証）: 【必要な検証】制御可能な保留Promiseを使い、同一・異内容Result、先行失敗後の後続、待機中の認可失効・世代変更を確認する。Commandは送信保留中の同一・異内容、送信成功・失敗、失敗後のMap状態を確認する。CLARIFY／DRAFT両方の生成payloadを共通validatorで検証し、旧digestを変更しないこと、再生成後のunknownを確認する。修正後は対象Unitと関連Integration、型検査・Lint・git diff --check、最終Snapshotのnpm run checkと必要なCI Gateを実施する。

## Follow-up

- なし
