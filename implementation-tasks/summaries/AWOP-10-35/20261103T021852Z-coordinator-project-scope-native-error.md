# Project Contextの拒否処理

- Project Contextの独自エラー生成と判定を除去し、標準Errorで固定の拒否理由を返す。発行済みContextの検査、Project IDの照合、拒否時のID非開示は維持した。エラー識別値は従来の`code`から`cause`へ移した。
- Specification Intent Reviewでは発行済みContextを直接確認して、従来どおりProject範囲の拒否へ変換する。入力getterが偽装エラーを投げて拒否分類を変えないよう、own data propertyだけを読み取る。
- Control Planeのアプリ型検査、テスト型検査、関連55件の局所テストと、対象差分の`git diff --check`が成功した。Project Contextを直接呼ぶtry/catch 175箇所を調べ、コード判定を含む箇所を確認した。
- 最初の独立レビューで判明したSpecification Intent Reviewの拒否分類変更を修正した。再レビューは該当修正とgetter対策を確認したが、間接利用の全経路については部分報告である。専用実DBと実APIのProject分離・rollback・応答検証は未実施であり、最終受入は未完了。
