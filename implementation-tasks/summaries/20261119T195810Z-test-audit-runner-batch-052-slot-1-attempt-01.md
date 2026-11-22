# test-audit-runner-batch-052 実行Summary

- Task: test-audit-runner-batch-052
- Worker: slot-1
- Attempt: 84cb5dad-b04f-41b0-bc11-080421706a9d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:58:10.647Z

## 実行結果

読み取り専用の静的監査。対象は各5宣言、合計10宣言・通常登録10テスト。主分類はA 9、U 1、B/C/D/E/F 0。ループはテスト登録ではなく各テスト本体内の反復である。分類は対象境界の証拠に基づくもので、リポジトリ全体での一意性を完全に証明したものではない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連要件および関連テスト: 実施。テスト実行・外部接続は契約に従い未実施。

## Findings

- 報告（未検証）: CI実行条件: .github/workflows/ci.yml:3-7,72-76 はPRとmainへのpushでテストをコンパイル後、unitを実行する。package.json:21-23のunit globは両対象を含み、tsconfig.test.json:2-8はtests/**/*.tsをコンパイル対象にする。成功するCI runが存在することや実際の実行結果は未確認。値と実行状況は独立し、価値のあるテストでもCIが前提段階で失敗すれば実行されない。Dと判定できる条件は見つかっていない。
- 報告（未検証）: tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:216 — A: 送信失敗でNOT_NOTIFIEDを保持し、別Sessionで同一commandを再受信後、commit回数1、NOTIFIED、送信先Sessionを検証する。Gitは偽実装、Journalは一時ファイル。integration/awop-09-19-c11-finalizer-production-session.test.ts:208,320-405は同一SessionでのREJECTED後再送であり、Session再接続と同じ境界とは断定しない。
- 報告（未検証）: tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:246 — A: 1登録内でsession、restore generation、Project、Task、Executionの5条件を順に実行し、それぞれの拒否メッセージとcommitCalls=0を検証。独立した5テストとして登録されず、途中で失敗すれば後続反復は実行されない。権限と古いSessionの防御に関係する。
- 報告（未検証）: tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:293 — A: 送信失敗後にIngressを再構成し、pending resolver経由の再送、commitCalls=1、NOTIFIED、送信1回を検証。JournalとFinalizer自体は同じインスタンスを再利用するため、完全なプロセス再起動やJournal再オープンの検証ではない。
- 報告（未検証）: tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:335 — A: Finalizer未設定のIngressが依存不足エラーで拒否するfail-closed経路。commitCalls=0も検証するが、そのカウンタのFinalizerは未設定Ingressに接続されておらず、このアサーション単独ではGit呼出し不在の強い証拠ではない。
- 報告（未検証）: tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:363 — U: 偽fetchでBearer認証、bodyへのcredential非混入、claim/deliveryのversion、3 endpointの順序、CLAIMEDとACCEPTEDを検証する。テスト名が示すSession bindingについて送信bodyのSession値や異なるSessionの拒否は検証しない。認証経路の価値はあるが、同じ入出力境界の他テストとの完全な重複・独自性は確認できず、Bにも分類しない。
- 報告（未検証）: tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:16 — A: 現在のTask Sessionからclaimに渡すversion/sessionId/restoreGeneration/schemaVersionと、CLAIMED messageのdispatchを検証する。HTTPとdispatchは偽実装であり実サービス境界ではない。
- 報告（未検証）: tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:54 — A: 1登録内でsession、generation、runner、missing、shutdownを反復し、claim完了前の変更や停止後にdispatchしないことを検証する。5登録ではなく短絡する1テスト。
- 報告（未検証）: tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:101 — A: 偽HTTPでprogress POSTと認証ヘッダー、503から再試行した同一body、sessionId/restoreGeneration/runnerIdの3不一致およびchannel close後の送信拒否を検証する。3不一致は単一テスト内部の反復。認証値の正しさやサーバ側冪等性は検証していない。
- 報告（未検証）: tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:136 — A: credential lookup待ちの間にcloseまたはabortした場合、lookup解放後のprogress送信を阻止する競合境界を検証する。sends=1は事前のconnect送信だけを許す。close、abortは1登録内の2反復。
- 報告（未検証）: tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:170 — A: commandとSessionのRunner不一致を拒否し、repository binding sourceを呼ばないことを検証する認可境界。
- 報告（未検証）: 正式要件との関連: spec requirements/04-workflow.md:162-190はFinalizerの責務、認可・前提条件とGit書込み前の照合を規定し、requirements/12-acceptance-scenarios.md:155-161はFinalizerの操作ID・再送・安全停止を規定する。これらは全個別テストの独自性を保証するものではない。
- 報告（未検証）: 集計: static declarations 10、通常runtime registrations 10（各ファイル5）、A=9、U=1、B=C=D=E=F=0。内部反復はC11:246が5、C26:54が5、C26:101が3、C26:136が2。環境条件によるskipや動的test登録は対象2ファイルに見当たらない。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586aeはCoordinator提供値として扱った。会話開始時のgit状態スナップショットも同じ短縮commitを示すが、現在のHEADや後続差分は独立に検証していない。過去の監査分類は参照していない。

## Follow-up

- C11:363のSession bindingの真のカバレッジと重複を確定するには、同一HTTP request境界とSession不一致時の応答を検証する既存テストを照合する。
- 完全な再起動回復の保証が必要なら、C11:293とは別にJournal再オープンを伴う既存テストの有無を確認する。
