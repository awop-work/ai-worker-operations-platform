# test-audit-runner-batch-047 実行Summary

- Task: test-audit-runner-batch-047
- Worker: slot-3
- Attempt: 54b24da2-4c05-4eb3-a6d8-3d17b68cc72d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:46:49.868Z

## 実行結果

静的調査による分類。3ファイルにトップレベル18件、ループ内にサブテスト宣言1件があり、実行時は親18件＋生成子8件＝26テスト。主分類はA 24、U 2、B/C/D/E/F 0。Aは確認できた主要境界に基づく暫定的な保持判断であり、全リポジトリに同一障害を検出する別テストが存在しないことを証明したものではない。実行状態と価値は重なり得るため、CI対象という事実をAの根拠にせず、Dとの重複も別途確認した。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連要件と関連integration test: 完了。テスト・実装・外部接続は実行していない。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:72-76 はコンパイル後に unit suite を実行し、package.json:21-22 と tsconfig.test.json:7-8 は3ファイルを収集対象とする。条件付きskipは対象宣言内に見当たらない。実際のCI到達・成功は未確認。Dを裏付ける常に不成立の条件は発見していない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:32 — A: 2つの実ファイルoutboxによる同時markSent/enqueueの両結果をpendingで検証し、更新消失を検出。特定のスケジューリング強制はなく、全競合の証明ではない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:50 — A: quarantine後に別インスタンスで再enqueueしてもpendingに復活せず、理由とpayloadが残る永続性・冪等性を検証。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:68 — A: 同一bindingの重複publish、別インスタンスのresolve、変更されたrootの拒否を実ファイル境界で検証。タイトルのowner-onlyを実際のファイル権限statで検証してはいない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:99 — A: 8子テストを待機する親。排他的create競合後の安全な再照合をまとめて検証し、親単独の検査ではない。生成元は:110-122。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 identical publication: 初回ENOENT、write EEXIST後に同一データを再読込し成功、上書きなし。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 changed repository: EEXIST後のrepositoryId不一致を拒否し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 changed Runner binding: EEXIST後のbindingId不一致を拒否し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 changed local root: EEXIST後のroot不一致を拒否し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 changed remote: EEXIST後のremote不一致を拒否し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 missing reread: EEXIST後もENOENTの場合は失敗し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 malformed JSON reread: EEXIST後の不正JSONを拒否し上書きしない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:122 — A、子 invalid publication reread: EEXIST後の不正remote名を拒否し上書きしない。8子すべてでmkdir/read/write/readの厳密なmock順と700/600・wx指定も検査するが、その詳細のみではなく排他的生成と拒否の安全性が主な価値。実ファイルでの競合発生は検証しない。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:167 — U: 入力をtrusted sourceに渡し、その戻り値をstoreへ一度publishすることを検査。委譲とmock呼出回数以上の信頼境界を単独で実証するか、別の組立テストとの重複は未確定。
- 報告（未検証）: tests/unit/awop-07-12-r6-remote-cancel-runtime-state.test.ts:200 — A: 別operationの検証結果を拒否しoutboxに追加しないidentity境界。
- 報告（未検証）: tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts:101 — A: transport allowlist外の追加情報とrepository外相対pathを別々に拒否し、情報漏出・境界逸脱を検出。
- 報告（未検証）: tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts:115 — A: 正常roundtripと空treeの受理に加え、不正12入力を同じ登録テスト内で逐次検査。パラメータはmode、object、entry kind、change kind、tree外path、incremental operation、previousPath、重複proposal、欠落proposal、重複file、file metadata不一致、重複scope path。これらは12の独立登録テストではない。
- 報告（未検証）: tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts:158 — A: binary/symlink/submoduleの正常形式を受理し、形式とGit entryの4不一致・不存在および重複pathを拒否する。ループはassertion反復であり生成テストではない。
- 報告（未検証）: tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts:191 — A: 正常送信のsession/scopeと結果、送信失敗時の安全なエラー、異なるsessionIdの拒否を一件で検証。
- 報告（未検証）: tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts:212 — A: 読取不能fileをNodeと親Edge、unconfirmed itemとして残し、evidence/scopeを保ち、local rootやraw情報をdraftへ含めない複数の公開transport観測を検証。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:108 — A: MATCHEDな保存結果を送信後にNOTIFIEDとし、2回目は再観測・再送・side effect再実行しない。仕様根拠は requirements/09-interface-and-artifacts.md:121、requirements/12-acceptance-scenarios.md:311。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:163 — A: 実状態不一致でMISMATCHED、再開不可、未通知維持・送信なし。タイトルと異なりside effectの呼出カウンタ自体は設けていない。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:189 — A: 送信失敗でWAITING/NOT_NOTIFIEDを維持し、reconciler再作成後に再送・NOTIFIED化。journalは同じメモリインスタンスであり、実プロセス再起動や実ディスク永続性の検証ではない。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:228 — A: observer例外では送信せず、markNotificationSent例外または失敗結果では送信後もWAITING・再開不可・未通知。3障害を1登録にまとめる。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:265 — U: 不正reportを定型エラーにし、transport例外の同一オブジェクトを伝播する検査。重要な外部契約か内部adapterに留まるか、同一境界の代替検査は未確定。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:294 — A: STARTEDの観測結果保存失敗なら送信せず待機し、成功なら観測→報告してSUCCEEDED/NOTIFIEDへ移す。
- 報告（未検証）: tests/unit/awop-09-02-git-notification-reconcile.test.ts:344 — A: current sessionからreport envelope・scope・payload identityを構成する公開transport形状を検証。tests/integration/awop-09-02-git-notification-reconcile.test.ts:95 はreconnect経由の実sessionも検証するが、別経路と現在sessionの条件差があり、同一境界・障害を十分に検出するBとは断定しない。
- 報告（未検証）: B/Eは一致する入力境界・観測結果・故障まで確認できた代替テストを特定できず付与しない。C/Fも不要・到達不能と断定する十分な証拠なし。競合子のmock呼出順など、Aケース内にも低価値になり得る個別assertionが混在する。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586ae は指定されたものとして扱った。開始時statusには同じ短縮commitが示されるが、現在のHEADやその後の変更を独立に検証する手段は使用していない。

## Follow-up

- なし
