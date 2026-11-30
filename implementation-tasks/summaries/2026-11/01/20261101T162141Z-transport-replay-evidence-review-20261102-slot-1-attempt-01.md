# transport-replay-evidence-review-20261102 実行Summary

- Task: transport-replay-evidence-review-20261102
- Worker: slot-1
- Attempt: 138f4318-7257-47af-a94c-4747cb012dee
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T16:21:41.797Z

## 実行結果

指定された replay 判定の変更について、具体的な実行時回帰や、finding 8 が対象とした独立フィールド条件の整理漏れは確認されなかった。比較スクリプトと結果は評価順序を含む同値性を一定範囲で裏付けるが、Task の REVIEW 状態などは比較対象に含まれておらず、永続的な回帰テストでもない。

## 変更Path

- なし

## 検証

- 指定された監査・レビュー・Worker 報告、比較スクリプト、比較結果、mutant 記録、DB 結果の読取: 実施。スクリプト、テスト、DB、ネットワークは実行していない。
- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 現行ソースは c401b73cf11a3c5f8c4a4b17b1dab7b8fd686462b049478b14860fb83d36507a で、指定された変更後 SHA と一致。変更前 SHA は比較結果と先行レビューの記録を確認した。
- 指定されたソース、Transport テスト、requirements/05-local-runner.md の読取: 対象判定と要件を照合。テスト結果は他者の記録として扱い、自身では再実行していない。

## Findings

- 報告（未検証）: 観察・finding 8 との照合: [task-transport.ts](../../[local path omitted] の workflow replay、WAITING／CANCELING safe-stop、STARTING result、WAITING event replay、STARTING Execution の WAITING event の6判定は、message kind と Task／Execution の独立フィールドを順に判定する。finding 8 が挙げた具体的な未整理条件は、この範囲に残っていない。workflow replay の照会は result、Task 存在、WAITING／DONE／REVIEW の場合に限られ、event の正規化は event・IN_PROGRESS・STARTING の判定後に行われる。先行レビューは変更前後の該当部分を直接比較し、回帰なしと記録している。
- 報告（未検証）: 観察・比較方法: [比較スクリプト](../../[local path omitted] は変更前後の判定部分を抽出して別々の async 関数にし、result・event・other、Task 6値、Execution 5値、replay／expired 各2値、event 2値、例外注入9種類の計6480ケースで比較する。7つの判定結果の JSON、外部へ伝播した例外の文字列表現、message.kind・task.displayState・execution.status・message.envelope・envelope.payload の Proxy 読取と lookup・expire・normalize 呼出しの順序を比較する。normalize またはその引数読取の例外は対象コード内で false に変換される挙動も、この観測結果に反映される。
- 報告（未検証）: 観察・microtask と例外: 各呼出し直後に1個の microtask を予約し、そのログ位置を getter・呼出しログとともに比較するため、その marker に対する順序の差は検出できる。lookup と expire は即時に解決または拒否する async stub であり、任意の遅延、複数段階の microtask、実際の DB 照会のスケジューリング全般を検証するものではない。例外注入は指定パスの全読取、または指定 stub の呼出しで発生し、同じ getter の特定回だけが失敗する状況や、例外の型・identity・stack は比較しない。
- 報告（未検証）: 比較の具体的な限界: Task の候補に REVIEW が含まれていないため、実コードで workflow replay 対象となる REVIEW 分岐は6480ケースでは直接比較されていない。payload.kind は Proxy getter として記録されず、normalizer 自体も実装ではなく単純な stub である。入力は有限の代表値で、抽出部分より後の認可・DB mutation は比較対象外。結果 JSON は両 SHA、6480件、一致を記録するが、個別ケースの出力や独立した再現ログは保存していない。
- 報告（未検証）: 観察・mutant control: [mutant 記録](../../[local path omitted] は workflowResultReplayCandidate 内の意図的変更による call trace の差を比較が検出したと記録する。変更内容や失敗ケースの詳細は記録されていないため、検出できる変異の範囲は特定できない。無関係な箇所を変更した先行試行は対象部分の検証にならなかったとも記録されている。
- 報告（未検証）: 観察・テスト証拠: Worker 報告は対象 unit 群54件成功・skip 0、build・最終 typecheck・lint・diff check 成功を記録する。ソース直接実行は alias 解決で失敗し、ビルド済みテストで成功した。DB 結果は Transport 7件、workflow replay 4件、result replay 3件の計14件成功・skip 0、sourcesMatch true を記録する。これらは記録上の結果であり、今回の個人実行結果ではない。指定 Transport テストには、今回の判定群の getter 順序、条件付き照会、例外、microtask を直接まとめて保護するテストは確認できず、比較スクリプトはリポジトリ内の永続的な回帰テストではない。
- 報告（未検証）: 未解決の別論点: [Runner 要件](../../[local path omitted] は受信ごとの最新権限確認と失効済み Runner からの更新拒否を求める。先行監査が挙げた、認可後の失効と書込み・受理済み queue 消費の前後関係に関する保証は、この変更の回帰とは別に仕様上未確定のままである。

## Follow-up

- 永続的な保護が必要なら、REVIEW 状態を含む replay 候補と、条件不成立時の照会・event 正規化の非実行を対象テストに追加する。比較スクリプトの結果だけでは将来の変更を自動で防げない。
- 認可済み操作と失効の優先関係は、先行監査の指摘どおり要件・正式判断で確認する。
