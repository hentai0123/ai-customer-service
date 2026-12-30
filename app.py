from flask import Flask,request,jsonify,Response,stream_with_context,render_template
import json,os,requests
from dotenv import load_dotenv
from db import daoru
load_dotenv()

app=Flask(__name__)

@app.get('/')
def qq():
    return render_template('index.html')

@app.post('/stream')
def a():
    data = request.get_json()

    if not isinstance(data,dict):
        return jsonify({
            "code":400,
            "msg":'返回的必须是字典',
            'answer':''
        }),400

    question=data.get("question",'')

    if not isinstance(question,str) or not question.strip():
        return jsonify({
            'code':400,
            'msg':'问题不能为空',
            'answer':''
        }),400

    question=question.strip()
    try:
        daoru("user",question)
    except Exception as e:
        print(f'用户消息导入数据库失败，原因{e}')

    api=os.getenv('api')

    if not api:
        return jsonify({
            'code':500,
            "msg":'api无效',
            'answer':''
        }),500

    URL="https://api.deepseek.com/chat/completions"
    HEADERS={'Authorization':f'Bearer {api}'}
    PAYLOAD={
        'model':'deepseek-chat',
        'messages':[{'role':'user','content':question}],
        'stream':True
    }

    def b():
        full_answer=''
        res=None
        try:
            res = requests.post(URL,headers=HEADERS,json=PAYLOAD,stream=True)
            if res.status_code!=200:
                print('deepseek连接失败')
                msg=f'deepseek调用失败，错误码{res.status_code},错误内容{res.text[:200]}'
                yield f'data: {json.dumps({"error":msg},ensure_ascii=False)}\n\n'
                yield 'data: [DONE]\n\n'
                return

            for i in res.iter_lines():
                i=i.decode('utf-8')
                if not i :
                    continue

                if not i.startswith('data: '):
                    continue

                i=i[6:].strip()
                if i=='[DONE]':
                    break

                try:
                    i=json.loads(i)
                    answer=i['choices'][0]['delta'].get('content','')
                except Exception as e:
                    print(f'回答提取失败，原因{e}')
                    continue
                if answer:
                    full_answer += answer
                    yield f'data: {json.dumps({"content":answer},ensure_ascii=False)}\n\n'

            if full_answer:
                try:
                    daoru("AI",full_answer)

                except Exception as e:
                    print(f'数据库导入失败{e}')

            yield 'data: [DONE]\n\n'


        except Exception as e:
            print(f'连接失败，原因{e}')
            yield f'data: {json.dumps({"error":"流式输出异常原因{e}"},ensure_ascii=False)}\n\n'
            yield 'data: [DONE]\n\n'
            return
        finally:
            if res is not None:
                res.close()

    return Response(
        stream_with_context(b()),
        mimetype='text/event-stream')


if __name__ == '__main__':
    app.run(host='0.0.0.0',debug=True)