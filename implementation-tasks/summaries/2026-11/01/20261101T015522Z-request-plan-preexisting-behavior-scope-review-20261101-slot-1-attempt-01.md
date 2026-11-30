# request-plan-preexisting-behavior-scope-review-20261101 実行Summary

- Task: request-plan-preexisting-behavior-scope-review-20261101
- Worker: slot-1
- Attempt: ee6bf250-cf68-4fe7-a54a-b8b40fa4d6cb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:55:22.003Z

## 実行結果

スナップショットと現行ファイルを比較し、依存関係・Task ID照合の追加による挙動変更と最小の切り戻し候補を特定した。旧コードには認可・障害を成功扱いする可能性と依存関係を照合しない経路があるため、単純な全文復元は安全な提案にならない。変更の個別所有者と、関連する全要件・受入条件の確定までは確認できていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/task-plan-repository-storage.ts src/control-server/request/request-plan-control.ts: 指定された現行SHAと両方一致。指定スナップショットとの実ファイル差分を確認した。
- git status --short -- 対象7ファイル: 対象7ファイルはいずれも未コミット変更あり。ワークツリー全体にも多数の未コミット変更がある。変更者の個別所有権は確認できない。
- テスト・DB操作: 契約の指示に従い実行していない。動的な結果は未検証。

## Findings

- 報告（未検証）: 確認事実: 旧 persistPlan は既存PlanのRequest・Contract・状態・scope・Task数を確認し、各非null Task IDで保存済みTaskを検索して属性を照合する。さらに各非null IDについて保存済み依存IDと要求依存IDをソート比較する。null IDのTaskが依存を持つ場合は拒否し、workflow admissionがある場合はnull IDを含む再送も拒否する。つまり永続化側の依存・ID照合自体は今回の追加ではない。参照: src/control-server/persistence/task-plan-repository-storage.ts:971、同:1066。
- 報告（未検証）: 確認事実: 旧 planMatchesProposal はTask数、属性、明示IDを確認するが、依存関係を確認せず、同一の保存済みTaskを複数候補に再利用できる。sourceなしのlocal cacheまたはrepository.read経路はこの照合だけでREPLAYするため、依存が変わっても受理され得た。これはスナップショット以前の欠陥・制約であり、今回新たに生じた挙動ではない。現行は一対一照合と別の依存グラフ検査を追加し、従来受理した一部の再送をCONFLICTにする。参照: src/control-server/request/request-plan-control.ts:838、同:1930。
- 報告（未検証）: 確認事実: Request Planは省略IDをProject・Request・Contract・配列indexから決定的に生成する。旧sourceあり経路では生成IDもpersistPlanの非null IDとして厳密照合されるため、以前明示した別IDを後から省略した再送や、並び替えで生成IDが変わる再送は通常CONFLICTとなる。現行resolvePersistedTaskGraphは省略IDを属性と依存から保存済みIDに対応付け、これらの一部を受理する。これは従来拒否された再送の受理拡大であり、依頼から必要と推定できない。明示IDは引き続き一致が必要。参照: src/control-server/request/request-plan-control.ts:797、src/control-server/persistence/task-plan-repository-storage.ts:824、同:1017。
- 報告（未検証）: 確認事実: sourceありでは旧実装も同じtransaction内でpersistPlanからreplayed:trueのadmissionを呼び、保存済みTask順を渡す。admissionは現行の認可・世代・競合等を確認し、replay時にはQueue Entryの存在と世代を確認する。現行createWithReplayはサービスの返却値を従来のCREATEDからREPLAYに変える追加も伴う。sourceなしでは旧サービスのreadとlocal cacheがpersistPlanの依存照合を先回りするため、両経路の旧挙動を混同できない。参照: src/control-server/persistence/task-plan-workflow-admission.ts:48、同:211、src/control-server/request/request-plan-control.ts:1970。
- 報告（未検証）: 確認事実: 旧sourceなしcreate失敗後のcatchはエラー種別に関係なくreadし、一致すればREPLAYを返す。そのため認可・ストレージ等の失敗が後続read成功で隠れる可能性がある。現行はrepository conflictだけを再照合するが、不一致時のエラーも元のrepository errorからcontrol conflictへ変える。これは純粋なguard整理ではなくエラー契約の変更を含む。旧catchの無条件復元は推奨しない。requirements/03-request-contract.md:197は認証済み境界とサーバー側検証を要求し、同:100は計画見直し時の現在の権限等の検査を要求する。
- 報告（未検証）: 確認事実: 現行の生成後Task ID重複拒否、planMatchesProposalの一対一照合、localPlanGraphs/localDependencyGraphMatches、matchesDependencyGraph、rejectExisting、createWithReplay/onReplay、およびsourceありのID再対応付けはスナップショット後の追加である。前二者も入力・再送の受理条件を変更するため、単なるguard cleanupではない。既存の依存先が提案内の明示IDに属する検査、transaction、認証・認可、admission、重複受付防止は別の既存安全境界として保持する必要がある。参照: src/control-server/request/request-plan-control.ts:784、同:817、同:844、src/control-server/persistence/task-plan-repository-contract.ts:42。
- 報告（未検証）: 提案: 最小の可逆的な修正候補は、まずsourceありのresolvePersistedTaskGraphによるID・依存の再対応付けを外し、旧persistPlanのID属性・永続依存比較とtransaction内admissionを維持すること。sourceなしの追加グラフ照合、localPlanGraphs、対応repository portとSQL helper、rejectExistingおよびcreateWithReplay/onReplayは、利用箇所を一緒に整理する候補である。ただし旧sourceなし経路の依存不一致受理・非一対一照合は安全上の既存問題なので、直ちに復元すべきと断定できない。認可・障害を隠さない限定catchは維持し、必要ならCONFLICT時だけ再読込する小さな修正として扱う。これらの安全上の例外は、厳密な旧挙動との不一致を明示して判断する。
- 報告（未検証）: テスト差分: tests/unit/awop-09-21-c2-request-plan-control.test.ts:684のgraph reader優先順位、同:729以降のdependency graph・生成ID衝突・historical duplicate照合、tests/integration/awop-09-21-c2/request-plan-control.test.ts:294以降の追加scenarioと依存変更・省略ID照合、tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:324以降のworkflow replay／oldIdReplayがdetourに対応する。各ファイル全体を戻さず、削除する能力だけに依存する期待値・fixture・importを選択的に整理する。競合、認可失敗、重複防止、transaction原子性を検証する部分は独立した価値を確認して保持する。
- 報告（未検証）: スコープ上の限界: 参照したrequirements/03-request-contract.mdには省略ID再送を新たに受理する明示要件は見つからなかった。一方、旧sourceなしの依存不一致受理を復元することが全ての正式要件に適合するとは、この確認だけでは証明できない。広範な未コミット差分の所有者も特定できないため、git resetやファイル単位の上書きは提案しない。

## Follow-up

- sourceなし再送の依存不一致・重複Task照合について、関連する正式Ticketと確定ADRを承認済み範囲で確認し、既存の安全上の欠陥を今回のスコープ内で維持修正するか判断する。
- 実装修正時は対象差分の所有者とguard cleanupの意図を確認し、sourceあり／なし、明示／省略ID、依存変更、認可・非conflict障害、競合作成、admissionとreceiptの原子性を対象テストで検証する。
