# test-audit-runner-impact-initial-followup 実行Summary

- Task: test-audit-runner-impact-initial-followup
- Worker: slot-1
- Attempt: 34d18a26-bcf4-4175-8132-dfc6ae2d92da
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-20T08:43:01.903Z

## 実行結果

読み取り専用の静的監査。両対象の登録ケースと生成パラメータを列挙した。旧manual impact経路の現行互換性と同境界代替の網羅性は確定できず、該当箇所はUとした。テスト・CIは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、fixture、関連unitテスト、package.json、CI workflow、requirements: 完了。テスト、CI、ネットワーク操作は契約に従い未実行。

## Findings

- 報告（未検証）: 判定の前提: Aは対象テストが観測する重要境界の維持を推奨、Uは互換性・同境界代替の証明不足。Aはリポジトリ全体で唯一と証明したという意味ではない。B/C/E/Fは必要な同等性・陳腐化の証明がないため付与しない。Dは価値と別に記載する。
- 報告（未検証）: 契約: requirements/03-request-contract.md:86-90 は安全な完全Snapshot、参照検証と3種のMap未提供理由を要求。:177-181 は新しい仕様生成と影響分析の同時保存、独立開始の廃止、旧Runner応答の受入れを規定する。REQUEST_IMPACT_ANALYSISの旧manual command自体が現在も到達可能か、互換対象かはこの文言だけでは確定しないため、その経路全体のF判定は不可。
- 報告（未検証）: CIの静的選択: runner/package.json:15-16,21-23 と .github/workflows/ci.yml:72-95 により、unit/initial-analysis/runner.test.tsはunit glob、integration/request-impact-analysis.test.tsはintegration globで選択される設定。CI成功・実行履歴は未確認。D: 選択漏れの証拠はない。
- 報告（未検証）: 境界: integration fixtureは実プロセス・一時workspace・journal・production hostを通すが providerは tests/fixtures/request-impact-analysis-provider.ts:21-62 の合成Nodeプログラム、transport・binding・認証はスタブ。実Codex/Claude、実Control Plane、OS sandboxの強制は検証しない。fixtureは中身を設定された応答として返すため、AIの推論品質や未提供理由からの自律的な判断は検証しない。
- 報告（未検証）: 同境界比較: tests/unit/request-impact-analysis.test.ts:25-73 はparser直接入力で異常入力の例外を検証するが、実プロセス・配送・workspace cleanupを通らずintegrationの同一失敗観測ではない。tests/unit/request-context-workspace.test.ts:84-121 は実ファイルと一部サブプロセス再構成を検証するがproduction hostやprovider実行は通らない。したがってこれらだけではBやEの根拠にならない。
- 報告（未検証）: integration/request-impact-analysis.test.ts:102 [CODEX, CLAUDE_CODE] U: 成功payload一致、再起動後配送一致、実行1回、2ソース不変、workspace削除、不要フィールド不在。CLI引数・snapshotはfixture:23-53が検証。parser単体:25-34は再配送・プロセスを観測せず非同等。manual互換性が未確定。
- 報告（未検証）: 同:122 [CODEX, CLAUDE_CODE × foreign Map reference, escaping relative path, absolute path in explanation, text instead of impact] U: 各SAFE_STOPPED、プロセス1回、workspace削除、配送にimpactAnalysisなし。unit parser:53-72はforeign/escaping/textの拒否を見るが実配送なし、説明文中絶対pathは同一入力でない。各ケースは旧manual経路の互換性未確定。
- 報告（未検証）: 同:130 [CODEX, CLAUDE_CODE] U: Map欠落入力で固定の空impacts・limitationsがそのまま成功配送される。unit parser:44-50も空結果を受理するが実プロセスではない。fixtureはあらかじめlimitationsを返すので、欠落をAIが認識・捏造しないこと自体は証明しない。
- 報告（未検証）: 同:139 [CODEX, CLAUDE_CODE × provider failure, bounded output overflow] U: 失敗／過大出力それぞれSAFE_STOPPED、実行1回、workspace削除、候補未配送。parserテストはプロセス失敗や出力上限を扱わない。旧経路互換性未確定。
- 報告（未検証）: 同:150 [foreign owner, stale session, revoked registration, revoked consent] U: 各SAFE_STOPPEDかつprovider実行0。個々の認可・世代境界は異なり相互代替不可。real serverの認可や失効通知はスタブのため未検証。旧経路互換性未確定。
- 報告（未検証）: 同:162 direct local CLI U: CLI entryのstartFromCliがSAFE_STOPPED、provider実行0。WEB配送からの拒否とは入力境界が異なる。旧manual操作の存続要件未確定。
- 報告（未検証）: 同:169 [CODEX, CLAUDE_CODE] U: 64KiB超Mapと長い会話、末尾nodeをsubprocessがファイルから発見し、その結果の成功一致、実行1、cleanupを確認。unit workspace:22-47の小snapshotとは大きさ・host配送が異なる。旧経路互換性未確定。
- 報告（未検証）: 同:185 consent revoked during preparation U: context loaderでconsent撤回、SAFE_STOPPED、provider実行1、候補未配送。:150の実行前失効とは時点・実行数が異なる。旧経路互換性未確定。
- 報告（未検証）: 同:193 stop after detail reading U: subprocessがworkspace読取後stop、SAFE_STOPPED、workspace削除。abort preparationのunit workspace:73-81は子プロセス開始前で異なる。子プロセスの個別PID消滅は直接assertしていない。
- 報告（未検証）: 同:209 [snapshot-secret, additional-secret, additional-absolute-path, stdin-resource-guard, full-request-resource-guard] U: 各SAFE_STOPPED・provider実行0。入力箇所と制限が異なる。workspace unit:50-59の人工validatorとsnapshotサイズのみでは同等でない。
- 報告（未検証）: 同:221 additional toJSON U: 1回だけserialize、成功、cleanup。fixture:43がexpected additional bytesを実読取照合。workspace unit:84-98も同一toJSON攻撃と値を検査するがhost/実provider経路なし。旧経路互換性未確定。
- 報告（未検証）: 同:231 [quoted additional key, escaped JSON in snapshot description] U: PAYLOAD_INVALID・実行0・一時親なし、早期filesystem不使用を検証。:209はstatusと実行数だけでエラー種別・早期filesystemを観測しない。
- 報告（未検証）: 同:253 [CODEX, CLAUDE_CODE] U: 空password/null secretと普通の説明の入力が成功しcleanup。偽陽性防止を実provider境界で観測するが、同一入力の同境界代替と旧経路互換性は未確定。
- 報告（未検証）: 同:264 [CODEX, CLAUDE_CODE × NOT_ANALYZED, DRAFT_PENDING_CONFIRMATION, CONFIRMED_MAP_UNAVAILABLE] U: reason入りsnapshotの子プロセス再構成一致、固定の各limitations成功、実行1、ソース不変、cleanup。unit workspace:100-121は同reasonの実subprocess再構成、unit impact:83-89はinstruction文言を検査するがproduction host配送を通らない。D: 固定応答なのでAIが理由を解釈して正しいlimitationsを生成する失敗は検出不能。
- 報告（未検証）: initial-analysis/runner.test.ts 共通: ingressとjournalは実装、transport・analyzer・repository resolverは原則fixtureスタブ（:151-244）。一部は実ディスクjournal、:561は実ローカルGit、:724以降のGit入力は注入runGit。実Server・本物のAI解析・networkは実行しない。
- 報告（未検証）: 同:290 A: journalの2回目書込み失敗でSTARTED維持、再試行RESULT_UNCERTAIN、analyzer計1、通知済み。:307は通知マーク失敗であり失敗時点・期待結果が違う。
- 報告（未検証）: 同:307 A: 3回目書込み失敗で未通知、再試行後同一配送と通知済み、analyzer計1。:606はsend自体の失敗でjournal書込み失敗と異なる。
- 報告（未検証）: 同:323 U: 1登録内のfinalized返値とforged例外両方を注入し、各期待例外、analyzer・送信0を検査。journalメソッド置換によるprivate例外識別が公開境界として独立維持すべきか、同境界の代替は未確認。
- 報告（未検証）: 同:360 A: 並行2受信が共にRECEIVED、分析1、送信2、draft IDとbinding IDを検証。逐次replay :379は競合を検出しない。
- 報告（未検証）: 同:379 A: session切替後DUPLICATE、分析1、送信4、draft ID一致。:394は再生成インスタンス・ディスク復旧で異なる。
- 報告（未検証）: 同:394 A: ディスクjournalを別Runnerインスタンスで読み再分析0、DUPLICATE、送信2、draft内graphを検証。:379は再起動せず永続復旧を検出しない。
- 報告（未検証）: 同:418 A: 1登録内の旧sessionと世代不一致両方で各所定例外、分析0・送信0。途中rotation :628とは入力・時間境界が異なる。
- 報告（未検証）: 同:441 A: 同bindingでbaseMapRootVersion変更後に拒否、分析1・送信2のまま。:994の初回digest不一致と異なる。
- 報告（未検証）: 同:454 A: 1登録内の不完全bindingと偽装例外についてBINDING_MISMATCH、分析0、秘密path非送信、同一結果replayを検証。単純identity不一致 :472-559は例外偽装や再送を検出しない。
- 報告（未検証）: 同:472 A: 他Project bindingでPROJECT_SCOPE_MISMATCH、分析0、送信1、draftなし。
- 報告（未検証）: 同:495 A: 他Repository bindingでREPOSITORY_MISMATCH、分析0、送信1。
- 報告（未検証）: 同:517 A: 他Runner bindingでRUNNER_MISMATCH、分析0、送信1。
- 報告（未検証）: 同:539 A: 古いrepositoryRunnerBindingIdでBINDING_MISMATCH、分析0、送信1。scope ID不一致 :986はresolverではなく受信scopeの拒否。
- 報告（未検証）: 同:561 A: 実ローカルGitのorigin置換を検出しBINDING_MISMATCH、分析0、送信1、root非開示。tests/unit/initial-analysis/repository-binding.test.ts:244は登録時の置換であり、このingress実行時検証とは境界が異なる。
- 報告（未検証）: 同:606 A: 2回目send失敗後session変更して再受信、RECEIVED・分析1。:307はjournal通知マーク失敗。D: replayされた内容の同一性や実際の永続化後の別インスタンス再起動はこのケース自体ではassertしない。
- 報告（未検証）: 同:628 A: 分析中session変更で旧実行がstale例外、送信0、次受信RESULT_UNCERTAIN、分析1、新sessionのみ送信。:418は分析前の拒否。
- 報告（未検証）: 同:679 A: incremental結果をinitial draft境界に渡すとANALYSIS_FAILED・送信1。初期解析のrepository全体とDraftの区別はrequirements/08-maps.md:142,219。
- 報告（未検証）: 同:706 A: phase RESOLVING/ANALYZING/PUBLISHING、sequence 1/2/3、binding/session/generation一致、重複受信では追加進捗なし・分析1。:801はheartbeat再送で初期phase全体の同じ観測ではない。
- 報告（未検証）: 同:724 A: 1登録の5入力: 異なる正常SHA→BASE_COMMIT_MISMATCH、偽造例外・非同期例外・数値・不正SHA→ANALYSIS_FAILED。各SAFE_STOPPED、送信1、例外文の非開示。runGitは注入で、実Git結果ではない。
- 報告（未検証）: 同:749 [session, generation] A: Git mismatch分析中の世代／session変更で旧送信0・stale例外。sessionは記録したBASE_COMMIT_MISMATCHを再送、generationはjournal拒否かつ送信0。:628は成功分析後のuncertainで結果が異なる。
- 報告（未検証）: 同:777 A: analyzer例外時にRESOLVING/ANALYZING/FAILED、ANALYSIS_FAILED、秘密例外文なし。:724は結果配送を検査しprogress channelを検査しない。
- 報告（未検証）: 同:801 A: 仮想時計9,999msでは報告なし、10秒でheartbeat、失敗した報告と同一再送、次sequence、完了後停止、分析1。requirements/09-interface-and-artifacts.md:103の進捗間隔に対応。実時計・実HTTPは未検証。
- 報告（未検証）: 同:844 [session, generation] A: 分析中に各変更後30秒で旧progress増加なし、stale拒否、結果送信0、完了後も増加なし。:749はmismatch配送でprogress停止を観測しない。
- 報告（未検証）: 同:871 A: 停滞したheartbeat中に仮想時間を進めても同時send最大1、完了後PUBLISHING。:801の失敗再送は未完了送信の並行を検査しない。
- 報告（未検証）: 同:908 A: 有効期限切れはSAFE_STOPPED、分析0、progress0。reason codeはassertしない。
- 報告（未検証）: 同:919 A: draft初回配送失敗でSAFE_STOPPED、progressがPUBLISHING後FAILED/RESULT_UNCERTAIN、分析1。:606は2回目send失敗でprogressを観測しない。
- 報告（未検証）: 同:936 A: 初回progress送信失敗後同一報告再試行、phase順序、分析1、送信2。:801は処理中heartbeatの失敗で異なる時点。
- 報告（未検証）: 同:947 A: 応答しないprogress senderで仮想時間を進め、分析と結果送信が完了、send1回のみ、AbortSignalがabort済み、後続の増殖なし。実ネットワーク送信の中断は未検証。
- 報告（未検証）: 同:986 A: scopeのrepositoryRunnerBindingId不一致でscope denied、分析0、送信0。:539は解決後binding不一致で異なる認可境界。
- 報告（未検証）: 同:994 A: command digest不一致でinvalid、分析0、送信0、journal空。:441は有効digestの変更payloadを既存bindingと照合。
- 報告（未検証）: 未解決: manual commandが現行contract上の互換経路か、特定の到達可能dispatchと旧応答を含む正式Ticket・利用側参照を追加照合する必要がある。実行時修正・削除の推奨はしない。
- 報告（未検証）: 全項目は静的に観察したassertionとfixtureの挙動であり、実テストの成功を意味しない。Aの同境界唯一性は関連候補との比較までで、全runnerテストを網羅検索・同値性証明できていないため最終削除判定は保留。

## Follow-up

- REQUEST_IMPACT_ANALYSISの旧manual commandのcompatibility要件と現行dispatch参照を、正式Ticketおよび許可された利用側の範囲で確認する。
- A候補について同一入力・観測・失敗を備える他の安定テストを網羅照合し、必要ならUへ修正する。
- 固定provider応答ではreasonに応じたAI判断を検証できない点を、別の評価境界が必要か判断する。
