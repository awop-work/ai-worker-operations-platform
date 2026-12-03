# test-audit-web-approval-followup 実行Summary

- Task: test-audit-web-approval-followup
- Worker: slot-2
- Attempt: 41a69936-b1c4-4fc1-a13c-b6fbfd069ff0
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T06:30:34.722Z

## 実行結果

読み取り専用の静的監査。tests/request-contract-approval.test.ts の33宣言はループ展開後38登録。各登録を評価し、A 23、U 15。B/C/D/E/Fを主分類とした登録はない。Uは削除推奨ではない。基準コミットのHEAD一致、実行結果、CI実行履歴は未検証。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、関連API・候補テスト、requirements・対象Ticket、CI設定: 実施。テスト・コマンド実行は禁止のため未実行。基準コミットと現在のファイルの一致は独立検証していない。

## Findings

- 報告（未検証）: 対象の行番号は特記しない限り web/tests/request-contract-approval.test.ts。spec側は spec/ と表記する。Aはそのテストが重要な故障を検出するという判断であり、全リポジトリに代替がない証明ではない。Uは同一の入力境界・観測結果・故障を検出する代替、または検査対象の契約上の必要性が確定できない。
- 報告（未検証）: 登録数: :832–851は3件、:997–1022は2件、:1048–1075は2件、:1111–1148は2件。他のforは子登録ではなく各テスト内の入力またはassertion。途中の入力が失敗すれば残りは実行されない。
- 報告（未検証）: CI選択は価値と別: web/package.json:16–17、web/tsconfig.test.json:10–14、web/.github/workflows/ci.yml:3–7,59–60から対象はコンパイル後トップレベルglobで選択される構成。前段失敗やrunner不在はあり得るが、静的には常時非選択のDと判断する根拠なし。実際の到達・成功は未確認。
- 報告（未検証）:  :52 U — 6状態×16 withdrawal組合せについて受理DTO一致・凍結・余分な項目除去、他はINVALID_RESPONSEを確認。web/tests/request-center/api.test.ts:166–207は同じ表だがcreateRequestのPOST応答であり、対象のgetRequest GET応答、ラッパーとprojectionが異なるためBでない。spec/implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-01-D0/20260830T221712Z-worker-1.md:14,59は履歴上のWITHDRAWNと事前状態を示すが、全96組やfreeze保証の要否は確定しない。
- 報告（未検証）:  :99 U — 欠落、旧approvalKind、null fallback、現行優先の4入力でcycle投影、旧キー除去、freeze、スラッシュ入りID受理を確認。web/src/app/request-contract-approval-api.ts:175にfallback、spec/requirements/03-request-contract.md:187–193に初回・再承認の区別があるが、旧aliasの互換期間と同じGET応答境界の代替は未確定。
- 報告（未検証）:  :126 U — QUESTION・ANSWERと保存質問の会話GET投影を完全比較。spec/requirements/03-request-contract.md:70–80は会話と保存質問を要求するが、この厳密な投影全体の同一境界の代替は確定できない。
- 報告（未検証）:  :172 U — 質問欠落、answerMethod不正、重複、日時欠落・不正の5入力をINVALID_RESPONSEで拒否。:889のansweredQuestions検査は別フィールドであり同一入力でない。どの検証規則を削れるか未確定。
- 報告（未検証）:  :190 A — 保存質問2件の表示後、選択したIDの送信、再取得、回答済表示、選択肢削除、送信本文と成功表示を検査。spec/requirements/03-request-contract.md:74–80の重要経路。:252の読取回数の厳密値は操作順に結び付く補助assertionであり、UI成功と区別する。
- 報告（未検証）:  :267 A — 選択質問が再読取時に消えた場合、送信せず更新警告・回答済表示を出し、成功表示を出さない。古い質問への誤送信を検出。
- 報告（未検証）:  :368 A — 応答読み出し時に偽のアクセス拒否例外が投げられてもUNAVAILABLEへ変換し、元例外と私的プロパティを返さない。web/src/app/request-contract-approval-api.ts:902–910の例外境界。
- 報告（未検証）:  :470 A — 読取失敗から再読込中を経てreadyへ回復し、各段階で誤った表示を排除。失敗回復の利用者経路。
- 報告（未検証）:  :504 A — 未承認は別ユーザーに非表示、本人に表示、承認後は別ユーザーにも表示というUI判定。spec/requirements/03-request-contract.md:128–140に対応し、サーバ認可は検証しない。
- 報告（未検証）:  :510 A — 別人・準備前を拒否し本人と待機状態を許可するprecondition判定。spec/requirements/03-request-contract.md:185–193に対応。サーバ認可の証明ではない。
- 報告（未検証）:  :528 A — Contract版変更またはnullでstale・送信不可、同一版で送信可。仕様版更新後の誤承認防止を検出。
- 報告（未検証）:  :559 A — Request ID・version・statusの3入力、およびContract versionNumber単独変更でsnapshotを拒否。:528はContract IDと番号を同時変更するため番号単独の故障を代替しない。
- 報告（未検証）:  :578 A — 回答のAPI URL、questionId付きbody、CSRF header、credentials、cache、応答本文を検査。実networkやサーバ認可は未検証。
- 報告（未検証）:  :618 A — questionIdなしの追加入力をQUESTIONとして送信し、bodyにquestionIdが存在しないことを確認。:578のANSWERとは異なる送信契約。
- 報告（未検証）:  :633 A — CSRF cookie欠落でCSRF_TOKEN_MISSINGかつfetchなし。テスト名はanswerだが実入力にはquestionIdがなく、通常メッセージ送信である。
- 報告（未検証）:  :676 U — Request応答のoptional Plan ID・task表示状態、controlState operation補完、canReviewPlan、approvalCycleを検査。:730はplan専用ルートとreview結果で同一投影でない。各投影の同一故障を検出する代替は未確定。
- 報告（未検証）:  :705 U — Request GETの503→RUNNER_WAITINGとconversation POSTのopaque 409→reasonなしCONFLICTを一登録で検査。web/src/app/request-contract-approval-api.ts:819–845はplan系と非plan系で503を区別。:833はapprovalという別操作、web/tests/request-center/api.test.ts:142–153は別APIなのでBではない。
- 報告（未検証）:  :730 A — Request・plan・reviewのURL、review CSRFと本文・expectedPlanVersion、plan投影とREAPPROVAL_REQUIREDを検査。spec/requirements/03-request-contract.md:96の計画相談と再承認の主要API経路。ただしHTTP methodの明示assertionはなく、URL列の順序assertionは観測以外の呼出順にも依存する。
- 報告（未検証）:  :786 U — plan GETのtaskPlan=null、canReviewPlan=falseを保持。web/tests/request-contract-approval/scope.integration.test.ts:541–566はmock APIを用いたPlan到着UIであり、実API parserの同じ入力境界でない。
- 報告（未検証）:  :796 U — plan GET 404→NOT_FOUND、review 403→ACCESS_DENIED、plan GET 503→UNAVAILABLE。web/src/app/request-contract-approval-api.ts:823–844は最後のplan特有分岐を示すが、個々の同一操作・結果の代替は未確定。
- 報告（未検証）:  :833 REQUEST_PLAN_CONTROL_STALE U — approval 409でreasonなしCONFLICT。web/src/app/request-contract-approval-api.ts:831–835はbodyからstaleを推定しない意図を示す。別の409値は入力が異なり、厳密なBの代替ではない。
- 報告（未検証）:  :833 DUPLICATE U — approval 409をreasonなしCONFLICTにする。:705はconversation、web/tests/request-center/api.test.ts:142–153は別clientのsendMessageであり、同一approval入力境界ではない。
- 報告（未検証）:  :833 CONFLICT U — approval 409をreasonなしCONFLICTにする。他2値と期待結果は同じだが入力は異なり、厳密な同値代替は未確定。
- 報告（未検証）:  :853 U — replyPending=trueを保持し文字列'true'をINVALID_RESPONSEとして拒否。spec/requirements/03-request-contract.md:80は返信待ち状態の区別を要求。UI mockを使うweb/tests/request-contract-approval/scope.integration.test.ts:996はAPI応答parserの代替ではない。
- 報告（未検証）:  :865 A — 再読込時の回答済み質問をチェック付きで表示し再選択させず、未回答質問を保持。保存質問をめぐる重要な利用者経路。
- 報告（未検証）:  :889 U — answeredQuestions正常projectionと未回答とのID重複、不正型、配列内重複、日時欠落・不正の5入力の拒否。:172はunresolvedQuestions側で入力が異なる。同一故障に対する等価代替は未確定。
- 報告（未検証）:  :924 A — repositoryAssessmentsなしの旧Contractと4判断を含むContractをGET応答から完全復元。spec/implementation-tasks/03-request-contract/tickets/AWOP-03-09-D3-scope-review.md:26は共通parserと旧Contract表示維持を明示。旧入力は互換対象でFではない。
- 報告（未検証）:  :934 U — assessmentsのnull、文字列、未知decision、重複、親参照path、範囲外criterion、REFERENCE_ONLYへの変更要求という7入力をINVALID_RESPONSEで拒否。web/src/app/request-contract-approval-api.ts:369–390は共有parser呼出を示すが、同じGET境界で同じ観測・故障を持つ代替や単体検査の十分性は未確定。
- 報告（未検証）:  :948 A — ダイアログでRepository名、4判断、理由、path、criterionを表示し内部IDを隠し、閲覧だけではapproveしない。spec/requirements/03-request-contract.md:173に対応。元fixtureのrepositoryIds一致だけではサーバ側や別データの変更がないことまでは証明しない。
- 報告（未検証）:  :978 A — 名前取得失敗時に警告と理由を表示し内部IDを隠す。正常取得の:948とは失敗回復条件が異なる。
- 報告（未検証）:  :998 namesAvailable=true A — 旧Contractで名前と許可scopeを表示し、禁止scopeと内部UUIDを隠し、入力Contractを変更しない。旧Contract対応はspec/implementation-tasks/03-request-contract/tickets/AWOP-03-09-D3-scope-review.md:26に根拠。
- 報告（未検証）:  :998 namesAvailable=false A — 旧Contractで名前不明時の代替表示とscope、禁止scope・UUID非表示、入力不変を確認。trueとは名前取得失敗時の観測が異なる。
- 報告（未検証）:  :1024 U — settings GETのURL、名前projection、403拒否、別Project応答拒否を検査。web/src/app/request-contract-approval-api.ts:897–900はproject settings APIへ委譲し名前だけを抽出するが、project-settings側との同一呼出境界・観測・故障の完全一致は未確定。
- 報告（未検証）:  :1049 stale=false A — dialog表示だけでは承認せず、明示クリック後1回承認しdialogを閉じ成功表示。spec/requirements/03-request-contract.md:187–193の承認経路。
- 報告（未検証）:  :1049 stale=true A — 承認前再読取でContract IDが変わればapproveせず、dialogを閉じ更新を通知。:528は判定関数のみでUIの連携を代替しない。
- 報告（未検証）:  :1077 A — 承認前再読取で404となると会話・dialogを消し、非表示通知を出し承認しない。UI上のprivate stateの漏出と古い権限での操作を検出し、サーバ認可そのものは検証しない。
- 報告（未検証）:  :1112 reapproval=false A — 承認操作後、初期Plan準備表示、timer後のPlan表示と完了表示。web/tests/request-contract-approval/scope.integration.test.ts:541–566は既にAPPROVEDから始まるため同じ操作・観測ではない。:1138のREAD→APPROVE完全順序はmock呼出順の脆い補助assertionとして切り分ける。
- 報告（未検証）:  :1112 reapproval=true A — 再承認ボタン、再確認表示、timer後のPlan表示を確認。初回と異なるcycleと文言を通る。:1138の正確な呼出順は補助assertionであり、登録全体をCとはしない。
- 報告（未検証）: B/Eについて: 調べた具体候補は上記のとおり境界または入力・観測が異なるため、厳密な同値代替としない。Eに必要な十分なunit coverageと維持する実境界保証の両方も確認できていない。Dのassertion弱点とCI選択は区別し、個別の弱いassertionがあっても有意な検出を持つ登録をDにしない。Fについては特に旧Contract互換の明示根拠があり、不要・到達不能と推定しない。

## Follow-up

- なし
