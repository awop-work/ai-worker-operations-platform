# test-audit-runner-batch-051 実行Summary

- Task: test-audit-runner-batch-051
- Worker: slot-1
- Attempt: 41033a81-fce1-4bcc-8194-63d52d3eaf43
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:56:26.348Z

## 実行結果

静的監査: 36個のtest宣言、42個の登録テスト。主分類はA 39、B 2、C 1、D/E/F/U 0。テスト本体内のループは別の登録テストではなく、各テストの複数条件として記載。実行状態と検出価値は別軸であり、CI収集対象であることは成功や有用性を保証しない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連Scannerテストと要件: 完了。テスト実行・CI実績確認・Git HEAD照合は行っていない。

## Findings

- 報告（未検証）: 実行経路: package.json:15,21-22 の compile → unit glob が対象ファイルを収集し、.github/workflows/ci.yml:72-76 がPRおよびmainへのpush時に実行する構成。tsconfig.test.json:4-8 はtests/**/*.tsを含む。CIの前段失敗・ランナー不在等による実行可否は静的には不明。条件付きskipやonlyは対象ファイルに見られず、Dの根拠はない。
- 報告（未検証）: 要件根拠: requirements/09-interface-and-artifacts.md:222-228 は送信直前の対象検査、Queue待機と未検査データの送信禁止を規定。requirements/05-local-runner.md:86 は専用Queueを規定。Aは監査対象内の具体的な契約・重要フロー上の検出価値に基づく保守的判定であり、リポジトリ全体で数学的に唯一と証明したものではない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:97 A — completed Artifact cache requires the same normalized payload and authorized scope: content/body、metadataの表現と変更、別Projectを試し、受理・拒否とscan/send各1回を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:123 A — unknown combined delivery cannot retry without reconciliation [separate=false]: unknown送信後の再送拒否と送信1回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:123 A — unknown separate delivery cannot retry without reconciliation [separate=true]: 分離Scannerでも同じunknown送信の再送拒否。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:142 A — omitted combined delivery is unknown [separate=false]: delivery省略時にdirect/candidate/rescanの再送をすべて拒否、送信1回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:142 A — omitted separate delivery is unknown [separate=true]: 分離Scannerでdelivery省略と全3経路の再送抑止。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:166 A — exhausted known-unsent combined attempts can recover later [separate=false]: not-sentを2回失敗後、未完了から次の呼出しで成功・完了。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:166 A — exhausted known-unsent separate attempts can recover later [separate=true]: 分離Scannerで既知未送信の回復と回数を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:187 A — invalidating send outcomes stop combined retries [separate=false]: session無効化の失敗で追加送信せず失敗情報を返す。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:187 A — invalidating send outcomes stop separate retries [separate=true]: 分離Scannerでも無効化時の再試行停止。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:204 A — non-invalidating send outcomes allow combined retries [separate=false]: not-sent失敗後の2回目が成功。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:204 A — non-invalidating send outcomes allow separate retries [separate=true]: 分離Scannerで同じ既知未送信からの再試行成功。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:220 A — explicit send outcomes survive combined scan retries [separate=false]: 2回目の無効化失敗をSEND_FAILED、未完了、sendFailureに反映。名前と異なり明示的にscan失敗を注入していない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:220 A — explicit send outcomes survive separate scan retries [separate=true]: 分離Scannerで2回目の明示的失敗を反映。scan失敗は注入していない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:239 A — explicit sender exceptions cannot impersonate a reusable session failure: 例外のgetterを読まず安全側の無効化とし、例外本文を返さない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:252 A — explicit send results do not bypass scanner rejection: Queue失敗時は送信コールバックを実行せず、送信失敗とは別扱い。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:266 A — retries scanner failures but sends only after one passed scan: Queue失敗2回後にscan成功・送信1回、試行数と完了状態を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:303 A — keeps scan and bounded send retries in the same queue pipeline: scan後にnot-sent送信を3回まで行い成功値・試行数を確認。イベント順とQueue呼出し回数は実装詳細も含むが、順序・bounded retryも検出。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:337 A — does not complete a required Artifact when all send retries fail: 2回失敗後BLOCKED、未完了、completion禁止を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:366 B — rejects a forged PASSED payload at the Scanner send boundary: 代替 tests/unit/awop-09-09-secret-scan-quarantine.test.ts:286-308 は同じsendScanned境界で発行証明なしPASSEDをINVALID_INPUTとし送信させない。代替には同一テスト内で先に成功送信1回があるため最終sends=1。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:386 A — serializes same-Artifact workflows and deduplicates successful sends: scan/send中の並行2要求で各1回、双方成功と完了を確認。queue.calls=6は内部回数に依存する追加assertion。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:465 B — a later failed duplicate cannot roll back successful completion: 代替 tests/unit/awop-09-09-secret-scanner-retry.test.ts:386-460 は同じArtifactの送信中に重複要求を投入し、二重コールバックを抑止、双方成功と完了維持を確認。対象の重複callbackは呼ばれればthrowするが、実際に呼ばれないことを検査する境界は同じ。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:511 A — candidate resends for one Artifact share the same ownership: 同一previewの並行rescanを2回開始し、送信1回と双方成功・完了を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:555 A — invalid Scanner input stops before Queue dispatch without retrying: body欠落で規定エラー、Queue・送信とも0回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:568 A — thrown values cannot impersonate a trusted input outcome: 偽input-error codeの例外を2回再試行してSCANNER_FAILED、送信なし・例外本文非開示。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:587 A — a combined send retry stops when its Project or generation changes after a failed callback: テスト内部でchanged=[project,generation]、not-sent後の変更で再送を阻止。private-send-retry-failureの非包含assertionはそのmarkerを入力しておらず単独では漏洩検査にならない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:633 A — cached completion and uncertain sends never disclose scan content across scope or revocation: 内部mode=[completed,uncertain-combined,uncertain-separate]、scope各要素や循環recordの変更、認可中変更、失効と各送信経路でscan/response非開示、送信1回を確認。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:745 A — bound receipts require current authorization and generation while allowing an opaque Date: Dateを含むscopeの正当な再利用、認可中変更、scope変更、失効、credential停止、generation変更と復旧、送信1回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:825 A — cached content is withheld if generation changes after the authorization callback: キャッシュ再認可中のgeneration変更時にscan/response非開示・再送なし。generation getterの3回目という故障注入は実装順序に敏感。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:867 A — a Project mutation while the detector runs prevents a send: bound gateで検査中にrecord Projectを変更、送信を抑止。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:888 A — an opaque gate cannot send after the record Project changes during authorization or scanning: 内部stage=[authorization,scanning]、opaque gateにおける変更で両方とも送信なし。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:935 A — a scan cannot return a passed proof after its record Project changes: scan単体の検査中Project変更でFAILED/QUEUE_FAILED。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:969 A — a restore generation change while scanning prevents a passed scan or send: 内部operation=[scan,send]、検査中generation変更でPASSED/SENTを返さず送信なし。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1009 A — a Project mutation inside the Scanner callback prevents a send: Scanner callback境界でProject変更後に実senderを呼ばない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1034 C — reauthorizing a cached result does not pass its scan body to the scanner: 実際に検出するのはキャッシュ再認可時のsendScanned呼出しの不在と送信1回。authorizeScopeなど他のscannerメソッドの引数は検査しておらず、名前の広い本文非開示保証までは証明しない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1054 A — completion stays bound to the scope captured when sending starts: 送信中scope変更後、変更scopeは拒否、元scopeはキャッシュ成功、送信1回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1078 A — a completed callback is never sent again after an invalid Scanner response: 内部method=[scanAndSend,sendScanned]×response=[copy,malformed,throw]の6組。copyは成功を保持、malformed/throwは未完了で再送抑止、例外本文非開示。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1122 A — Scanner claims cannot make an unrun or failed callback successful: 内部method=[scanAndSend,sendScanned]×behavior=[not-run,failed]の4組で偽SENTを拒否、未完了・例外本文非開示。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1160 A — retry accepts copied issued proofs but does not send forged or altered proofs: 内部method=[scanAndSend,sendScanned]×proof=[copy,forged,altered,altered-metadata,altered-id]の10組。copyのみ送信し、偽造と各変更を抑止。Scanner単体テストとはretry経由の境界が異なる。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1200 A — a record-dependent gate is rechecked after scanning and between send attempts: 内部stage=[scan,send-retry]、record認可失効で検査後または次の送信前に停止。private-send-detailの非包含assertionには該当markerの入力がない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1257 A — standalone Scanner operations recheck a record-dependent gate: 内部operation=[scan,scanAndSend,sendScanned]、各公開操作における認可失効で失敗・送信なし。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1303 A — a throwing sender leaves delivery uncertain across all Artifact routes: 内部firstRoute=[direct,candidate,rescan]×combined=[true,false]の6組、例外後に3経路で再送せず送信1回。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-retry.test.ts:1333 A — an unknown send outcome blocks direct and candidate retries: 内部combined=[true,false]、不正なundefined結果を安全側の無効化として扱い、direct/candidate/rescanで再送しない。
- 報告（未検証）: 登録生成はtests/unit/awop-09-09-secret-scanner-retry.test.ts:122-237のseparate=[false,true]のみで、6宣言から12登録テストを生成。その他のforはtest callback内の条件反復であり、各々1登録テスト。実際の反復完了数は途中失敗があれば変わる。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586ae は依頼により指定されたもの。現HEADや作業差分はこの監査で独立検証していないため、同一snapshotであると断定しない。

## Follow-up

- なし
