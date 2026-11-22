# test-case-audit2-runner-vm-task-boundary 実行Summary

- Task: test-case-audit2-runner-vm-task-boundary
- Worker: slot-2
- Attempt: 75918a47-3579-4a1c-beff-cfb9b5c0810f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T17:17:29.922Z

## 実行結果

指定42宣言を照合し、1件を削除可、41件を未判定とした。対象テストが呼ぶ実装の多くは許可された読取範囲外のtests/fixturesにあり、正式Ticketも提示されていないため、製品経路と検証目的を十分に照合できなかった。ファイル変更とテスト実行はしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象固定コミット8b19f239580201c5b686fb65d7850c9439cbde6fと一致。
- 許可された要件、対象テスト、近接テスト、Runner実装、CIの読取: テスト実行なし。npm testはUnit中心で、CIは別途Integrationを実行する。実Guestの4宣言は環境変数による条件付き登録。
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|118|未判定|Guest全体の制限とbaseline・cleanupの観測を分類する。誤分類時は制限の適用を誤認し得る|同ファイル:118,143、src/security/vm-task-os-boundary.ts:42。fixture側分類器と正式Ticketの対象範囲が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|157|未判定|未設定・未実効・観測不足の区別を誤ると制限の状態を誤報する|同ファイル:157,172。fixture側分類器と正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|183|未判定|認証済みGuestの資源別観測を誤って理由コードへ変換すると制限の失敗を隠す|同ファイル:183,230,251。fixture実装と正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|276|未判定|process単位のメモリ制限をVM全体と誤認すると隔離の実効性を過大評価する|同ファイル:276,307,319、requirements/01-overview.md:73。fixture実装と検証目的の正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|341|未判定|不正な観測や未解放の共有を成功扱いすると安全な判定を誤る|同ファイル:341,349,359。fixture実装と正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|382|未判定|選択した資源以外を測定済みと誤報する可能性がある|同ファイル:382,398、同ファイル:415。選択結果を使うfixture経路と代替範囲の確認が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|415|未判定|選択資源のbaselineと超過負荷の実行順や対象を誤ると測定結果を取り違える|同ファイル:415,434,442。fixture orchestration実装と正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|457|未判定|baseline失敗または共有未解放後に次のGuestを起動すると測定とcleanupの安全性が損なわれる|同ファイル:457,478,506。fixture実装と正式Ticketが不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|525|未判定|未認証結果を資源制限の証拠として受理すると測定を誤認する|同ファイル:525,540、同ファイル:1896。fixtureの認証・分類経路と両テストの代替関係が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|550|未判定|Host診断へ非許可値が混入すると内部情報が診断に現れ得る|同ファイル:550,567,583。fixture実装と診断の出力先・正式要件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|586|未判定|固定負荷が資源の実測条件を満たさないと測定結果が無効になる|同ファイル:586,596,605、同ファイル:2484。対象スクリプト本体と実Guest測定の代替可能性を確認できない。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|615|未判定|資源Taskの環境や制限引数が誤って渡ると制限測定が成立しない|同ファイル:615,623,635。Guest Agent本体と動的代替検証が読取範囲外。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|668|未判定|資源負荷の引数やtimeoutを誤ると別の操作を測定する|同ファイル:668,680、同ファイル:2421。fixtureの要求生成経路と代替確認が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|687|未判定|資源指定または明示ゲートが不正なままGuest probeが起動するおそれがある|同ファイル:687、同ファイル:2483。fixture起動経路と正式な実行条件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|727|未判定|未実測の境界を利用可能と誤認するおそれがある|同ファイル:727,731、src/security/vm-task-os-boundary.ts:42。fixtureの結果が製品判定へ渡るか未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|756|未判定|Guestでの観測をproduction能力として誤認するおそれがある|同ファイル:756,806、requirements/01-overview.md:73。fixture投影結果と製品能力判定の関係が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|820|未判定|不正なHost証拠を受理すると境界測定の成否を誤る|同ファイル:820,828、同ファイル:1896。各fixtureの検証境界と代替範囲が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|834|未判定|VM起動・Guest起動・mount失敗の区別を失うと失敗地点を誤認する|同ファイル:834,852、同ファイル:1033。fixture分類の利用先と必要な診断粒度が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|867|未判定|Guest起動とconsole marker経路の失敗を混同すると障害診断を誤る|同ファイル:867,918、同ファイル:1033。fixture観測経路と正式な診断要件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|936|未判定|Guest終了未確認時に固定レベル結果やconsole状態を失うと証拠を誤って報告する|同ファイル:936,987。fixture投影実装と正式な報告要件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1008|未判定|起動またはconsoleの信号がない状態を確認済みと扱うおそれがある|同ファイル:1008,1026、同ファイル:1033。両projectionの実装と代替関係が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1033|未判定|信号欠落、mount失敗、console経路失敗を混同すると診断を誤る|同ファイル:1033,1042,1061,1079。startup diagnosticのfixture実装と正式要件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1104|未判定|起動や停止のtimeoutと共有解放の確認を混同するとcleanup状態を誤る|同ファイル:1104,1113,1145,1176。fixtureのphase処理と正式な診断要件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1194|未判定|診断専用ゲートなしでGuest診断を開始するおそれがある|同ファイル:1194,1198、同ファイル:2347。fixtureの起動前ガードと実行契約が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1215|未判定|hardware model欠落や別bundleを受け入れるとGuest検証に失敗または誤った対象を使用し得る|同ファイル:1215,1236、同ファイル:1280。bundle検証実装と正式な対象条件が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1246|未判定|test-only activationが不正でもGuest準備へ進むおそれがある|同ファイル:1246,1254,1259、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:27。R8とR10の起動境界は異なり、fixture実装なしでは代替を確認できない。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1280|未判定|VM構成または起動終了処理の不整合をGuestを起動するまで検出できない|同ファイル:1280,1347、同ファイル:1449。fixture Swift本体と両構成の差が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1442|削除可|対応HostでR9構成の検証失敗を渡した際、テスト内ヘルパー自身がassertionを投げることだけを確認する|同ファイル:1414,1429,1442,1521。製品コードを呼ばず、実際の構成チェックは1449行の宣言が同じヘルパーを使用する。: 削除可
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1449|未判定|対応HostでR9構成の検証失敗を見逃すとGuest実行前の構成不備を見落とす|同ファイル:1449,1511,1521、同ファイル:1280。fixture Swift本体と構成検証の正式な目的が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1564|未判定|TypeScript emit後にsetup assetを解決できないとGuest probeを準備できない|同ファイル:1564,1575、同ファイル:1581。asset解決実装と実測側での代替検証が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1581|未判定|Worktreeの固定入力欠落や未追跡により厳格なVM validatorが起動を拒否する|同ファイル:1581,1588,1607、同ファイル:1617。fixture準備・validator実装と代替の条件が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1617|未判定|Host preflightの失敗段階を誤るとGuest起動前の拒否理由を誤認する|同ファイル:1617、tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:224。fixture HostとR10 Hostの分担が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1810|未判定|引数の解釈や各process階層からのcontrol/resultアクセスが誤ると境界を破る|同ファイル:1810,1890、同ファイル:2187。実行するfixtureコマンドと静的検査の代替範囲が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1896|未判定|偽造・古いTask結果を受理すると別実行の結果を採用する|同ファイル:1896,1909,1922、tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:174。fixtureプロトコルとR10製品境界の認証経路・代替関係が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2034|未判定|未認証や不正な終了コードを許可済み分類として返すと結果を誤報する|同ファイル:2034,2054,2072、同ファイル:1896。fixture分類器の実装と代替の網羅範囲が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2080|未判定|不正なsocket要求の受理やprocess treeの停止失敗で不正実行または残存processが発生する|同ファイル:2080、requirements/07-conflict-and-gates.md:360、src/runtime/installed-vm-task-boundary.ts:94。Guest Agent実装と製品停止経路との対応が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2187|未判定|socket境界や権限分離の変更でTaskが結果を偽造できるおそれがある|同ファイル:2187,2201,2214、同ファイル:1810。静的検査対象のfixture本体と動的検証の対応が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2245|未判定|Guest起動、mount、marker、終了経路の接続が壊れると実測またはcleanupが失敗する|同ファイル:2245,2277,2294,2332、同ファイル:2377。fixture本体と実Guestケースの代替範囲が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2348|未判定|明示ゲート付き実Guest起動診断の信号処理が壊れると診断結果が得られない|同ファイル:2347,2352,2365、同ファイル:1033。fixture実行経路と診断の正式な必要性が不足。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2377|未判定|実Guestで各process階層のWorktree、外部アクセス、停止・共有解放を測れないと隔離の実効性を判断できない|同ファイル:2373,2392,2397,2408、requirements/01-overview.md:73。fixtureと正式Ticketが不足し、R10実Guestテストとの代替を確認できない。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2421|未判定|実GuestでHost指示、認証結果、timeoutまたはcancel、共有解放が壊れると測定と後処理を誤る|同ファイル:2420,2424,2459、tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:369。fixture実装とR10ケースの実Guest条件・代替範囲が未確認。: 未判定
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2484|未判定|選択資源の実Guest probeが動かないと観測結果を得られない。assertionは資源制限の適用成功自体を必須としていない|同ファイル:2483,2491,2511、同ファイル:415。fixture実装と正式な測定受入条件が不足。: 未判定

## Findings

- 報告（未検証）: 観測: 対象42宣言のうち1442行は製品経路ではなく、同ファイル内のassertionヘルパーが失敗時にthrowすることを検査する。1449行の構成検査は同じヘルパーを実際の結果に適用する。
- 報告（未検証）: 観測: package.jsonのtestはUnit等を収集し、.github/workflows/ci.yml:78はIntegrationを別途実行する。ただし実Guestの宣言は対象テスト:2347,2373,2420,2483で環境変数を条件に登録されるため、通常のIntegration実行だけで各実Guest測定が行われたとは限らない。
- 報告（未検証）: 未解決: 指定読取範囲にtests/fixturesが含まれないため、対象テストのimport先の分類器、Guest Agent、Host、setupの実装を確認できない。正式Ticket・ADRも指定範囲外であり、試験fixtureの継続目的や後続テストによる代替を確定できない。

## Follow-up

- 残る41件の削除可否を確定するには、対象テストが参照するtests/fixtures/awop-05-11-c6-vm-task-boundaryと、該当する正式Ticket・ADRを読取範囲に追加する必要がある。
