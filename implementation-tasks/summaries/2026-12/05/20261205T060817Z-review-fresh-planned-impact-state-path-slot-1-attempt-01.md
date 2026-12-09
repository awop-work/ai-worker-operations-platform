# review-fresh-planned-impact-state-path 実行Summary

- Task: review-fresh-planned-impact-state-path
- Worker: slot-1
- Attempt: 980e5bd5-d614-46f0-9eb3-79ab88e3643a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T06:08:17.037Z

## 実行結果

初回の承認済み計画には、既存の保存済み再生と同じ状態順序の保持が必要です。修正はRunner内部の型付き結果と検証済み状態の受け渡しに限定できます。一方、raw JSONの重複キーには、型付き検査を通過しない秘密値を保存・送信し得る具体的な境界があります。

## 変更Path

- なし

## 検証

- 指定されたソース、現在の差分、正式Ticketの読み取り専用調査: 完了。実装、テスト、ビルド、外部Providerへの接続は行っていません。

## Findings

- 報告（未検証）: 【事実・初回の欠落】cli_adapters/mod.rs:518-530でstdoutは各Providerのparse_outputを経てValueになります。approved_plan.rs:4-17は最終テキストをValueに再parseします。host.rs:490-496は検証済みValueだけをStore::finishへ渡し、journal.rs:158-178はそのValueからentry.rawを再生成します。このため初回配送とJournalには元のplannedImpact stateのオブジェクト順序が残りません。既存の再生経路はhost.rs:411-419、transport/conversation.rs:97-120で保存済みrawを検証済み結果と照合して状態だけを差し替えます。
- 報告（未検証）: 【事実・正確な入力境界】Codexはcli_adapters/codex.rs:16-36で最後のitem.completedのitem.type=agent_messageにあるitem.text、またはtype=agent_messageのtextをStringとして選びます。承認計画のJSONはその文字列の中です。Claudeはclaude.rs:25-27でstdout全体をValueにparseし、approved_plan.rs:5-17でtype=resultかつ成功時に非nullのstructured_outputを優先し、なければresultを選び、文字列なら再parseします。structured_outputがオブジェクトの場合、現在のClaude parse_output時点ですでに順序が失われます。選択された同一の入力からtypedとrawを並行して取り出す必要があります。
- 報告（未検証）: 【提案・最小の接続】run_provider_conversationとrun_verified_conversationの間に、承認計画専用の内部候補としてtyped入力と一時的なraw入力を組にして渡す。approved_plan::decodeでは同じ分岐でproposal単体、承認payload、完全なRUNNER_CONVERSATION_RESULTを処理し、checked_result、出力ポリシー、approved_plan.permits、session確認がすべて成功した後、検証済み結果を基礎にplannedImpactのbeforeState／afterStateだけを対応する候補から移したraw結果を生成する。元のstdout、封筒、説明文、未採用フィールドは保存しない。公開ConversationOutcome全体を変更する代わりにcrate内部のoutcomeまたは限定的なout引数を使える。
- 報告（未検証）: 【提案・必要な呼び出し側】cli_adapters/mod.rsのrun_provider_conversation、run_verified_conversation、execute_conversationおよび既存のテスト呼び出し、approved_plan.rsのdecode、host.rsのHost::run、journal.rsのStore::finishを調整する。finishには検証済みValueと任意の検証済みraw結果を渡し、parse後のValueが保存対象の検証済みValueと一致することを確かめたうえでentryのresultのみを差し替える。transport/conversation.rsのpreserve_statesを共通のcrate内部ヘルパーとして再利用し、初回もhost.rsの既存replay_raw出力を通してruntime/installed_conversation.rs:356-408、557-575から配送する。既存の他のStore::finish呼び出しはrawなしを維持できる。共有Protocol APIやControl Plane Runtime Sourceの直接importは不要。
- 報告（未検証）: 【重要な実際の漏えい境界】transport/conversation.rs:112はrawをValueにparseして全体の値を比較しますが、重複キーの前の値はValueでは消えます。例えばbeforeStateに同名キーを2回置き、先の値に秘密候補、後の値に無害な値を入れると、型付き出力ポリシーには後者だけが見える一方、同ファイル:146-151はstateのraw全体を配送します。既存の保存済みraw再生にもこの問題があります。初回の拡張では、state内の重複キーを再帰的に拒否するか、実効値だけを順序維持して再構築する必要があります。legacy_codec.rs:12-49のobject_entriesは重複時に後の値を採用しますが、そのままraw state全体をコピーすると隠れた値は除去されません。
- 報告（未検証）: 【検証提案】最小の入口はcli_adapters/mod.rsのrun_verified_conversationに注入可能なlaunch境界と、host.rsのJournal完了経路を接続したテストです。Codexの実際のイベント文字列とClaudeの成功result封筒（structured_outputオブジェクトおよびJSON文字列result）を使い、逆順のネストしたstateを含む承認済みproposalを通す。初回配送wire、Store::open後のReservation::Replay、再配送wireで同じstate順序と同じ結果ID・内容を確認する。Journalのresultを検査し、封筒の余分なフィールドや未採用テキストが存在しないことも確認する。installed_conversation.rs:729-774の既存テストは保存後に文字列置換しているため、初回経路の証明にはなりません。
- 報告（未検証）: 【Control Plane証明の境界】control-planeのconversation_legacy_digest.rs:310-365のdelivery_digestは配送wireからstateを取り出し、:387-418でProtocolのcompute_payload_digestを用います。同ファイル:438-473は固定TypeScript digestと順序変更時の差を示します。ただしdelivery_digestはpub(crate)で、Runnerから直接呼べる公開APIではありません。Runnerの生成した初回wireとreopen後wireをControl Plane側のテストへ同じfixtureとして渡し、同一のcanonical digestと、state順序変更時の不一致を検証するのが境界に沿います。既存テストの期待値はその完全なfixtureにのみ適用でき、任意のRunner結果に流用できません。
- 報告（未検証）: 【否定系と未確認】不正形式、秘密候補、approved contextと異なるgoal／evidence、typedとrawの構造・値の不一致、session失効ではraw候補を保存・配送しないことを確認する。安全停止結果を作るhost.rs:147-179、481-489では元候補を必ず破棄する。重複配送は既存の予約と結果IDを維持し、保存済み結果を再検証して再配送する。通常会話やintakeは従来の型付き経路を維持する。既存のstale確認はhost.rs:490-498とinstalled_conversation.rs:564-582にあり、変更時も保持が必要。実行テストは依頼により行っていない。
- 報告（未検証）: 【バージョンの扱い】対象TicketはAWOP-09-21-C3、状態DONE、対応要件の記載はcommit 9181b82です。Ticketの過去レビューにあるProtocol commit 8f19a52／a760826は当時の履歴であり、現在の固定依存バージョンを示す証拠として扱っていません。

## Follow-up

- なし
