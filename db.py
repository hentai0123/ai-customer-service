from dotenv import load_dotenv
import os,pymysql
from pymysql.cursors import DictCursor

load_dotenv()

def a():
    return pymysql.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT")),
        password=os.getenv("DB_PASSWORD"),
        user=os.getenv("DB_USER"),
        charset="utf8mb4",
        database=os.getenv("DB_NAME"),
        cursorclass=DictCursor
    )

def daoru(role,content):
    conn =a()
    cursor=conn.cursor()
    try:
        sql="insert into chat_messages(role,content)values(%s,%s)"
        cursor.execute(sql,(role,content))
        conn.commit()
        print('聊天记录已添加到数据库中')
    except Exception as e:
        print(f'聊天信息导入失败，已回滚，原因{e}')
        conn.rollback()
    finally:
        cursor.close()
        conn.close()


def chaxun(limit=5):
    conn = a()
    cursor = conn.cursor()
    try:
        sql='select * from chat_messages order by create_at desc limit %s'
        cursor.execute(sql,(limit,))
        res=cursor.fetchall()
        # print(res)
        cursor.close()
        conn.close()
        return res
    except Exception:
        print('查询失败，你输入的大概率不是整数')
        return

def shanchu(num):
    conn=a()
    cursor=conn.cursor()
    sql="delete from chat_messages order by desc limit %s"
    cursor.execute(sql,int(num))
