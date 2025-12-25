#!/usr/bin/env python3
"""
Storage Server - HTTP Bridge for Conversation File Operations
Provides REST API for browser to access USB filesystem via bash scripts
"""

import http.server
import json
import subprocess
import os
import sys
from urllib.parse import urlparse, parse_qs
import signal

PORT = 11435
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
FILE_OPS_SCRIPT = os.path.join(SCRIPT_DIR, 'file-ops.sh')

class StorageHandler(http.server.BaseHTTPRequestHandler):
    
    def log_message(self, format, *args):
        """Override to reduce logging noise"""
        pass
    
    def send_cors_headers(self):
        """Add CORS headers for localhost access"""
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
    
    def do_OPTIONS(self):
        """Handle preflight CORS requests"""
        self.send_response(200)
        self.send_cors_headers()
        self.end_headers()
    
    def do_GET(self):
        """Handle GET requests"""
        parsed = urlparse(self.path)
        path = parsed.path
        
        try:
            if path == '/ping':
                # Health check endpoint
                self.send_response(200)
                self.send_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'status': 'ok'}).encode())
                
            elif path == '/list':
                # List all conversations
                result = subprocess.run(
                    [FILE_OPS_SCRIPT, 'list'],
                    capture_output=True,
                    text=True,
                    cwd=SCRIPT_DIR
                )
                
                self.send_response(200)
                self.send_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(result.stdout.encode())
                
            elif path.startswith('/load/'):
                # Load specific conversation
                conv_id = path.split('/load/')[-1]
                
                result = subprocess.run(
                    [FILE_OPS_SCRIPT, 'load', conv_id],
                    capture_output=True,
                    text=True,
                    cwd=SCRIPT_DIR
                )
                
                if result.returncode == 0 and not result.stdout.startswith('error:'):
                    self.send_response(200)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(result.stdout.encode())
                else:
                    self.send_response(404)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'error': 'not_found'}).encode())
                    
            else:
                self.send_response(404)
                self.send_cors_headers()
                self.end_headers()
                
        except Exception as e:
            print(f"Error in GET: {e}", file=sys.stderr)
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode())
    
    def do_POST(self):
        """Handle POST requests"""
        parsed = urlparse(self.path)
        path = parsed.path
        
        try:
            if path == '/save':
                # Save conversation
                length = int(self.headers.get('Content-Length', 0))
                body = self.rfile.read(length).decode('utf-8')
                data = json.loads(body)
                
                conv_id = data.get('id')
                if not conv_id:
                    self.send_response(400)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'error': 'missing_id'}).encode())
                    return
                
                # Convert back to JSON string for bash script
                conv_json = json.dumps(data)
                
                result = subprocess.run(
                    [FILE_OPS_SCRIPT, 'save', conv_id, conv_json],
                    capture_output=True,
                    text=True,
                    cwd=SCRIPT_DIR
                )
                
                if result.returncode == 0 and result.stdout.startswith('saved:'):
                    self.send_response(200)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'success': True, 'id': conv_id}).encode())
                else:
                    self.send_response(500)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'error': 'save_failed'}).encode())
                    
            elif path == '/shutdown':
                # Graceful shutdown endpoint
                self.send_response(200)
                self.send_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({'status': 'shutting_down'}).encode())
                
                # Schedule shutdown
                import threading
                def shutdown():
                    import time
                    time.sleep(0.5)
                    os.kill(os.getpid(), signal.SIGTERM)
                threading.Thread(target=shutdown).start()
                
            else:
                self.send_response(404)
                self.send_cors_headers()
                self.end_headers()
                
        except Exception as e:
            print(f"Error in POST: {e}", file=sys.stderr)
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode())
    
    def do_DELETE(self):
        """Handle DELETE requests"""
        parsed = urlparse(self.path)
        path = parsed.path
        
        try:
            if path.startswith('/delete/'):
                # Delete conversation
                conv_id = path.split('/delete/')[-1]
                
                result = subprocess.run(
                    [FILE_OPS_SCRIPT, 'delete', conv_id],
                    capture_output=True,
                    text=True,
                    cwd=SCRIPT_DIR
                )
                
                if result.returncode == 0 and result.stdout.startswith('deleted:'):
                    self.send_response(200)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'success': True}).encode())
                else:
                    self.send_response(404)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({'error': 'not_found'}).encode())
                    
            else:
                self.send_response(404)
                self.send_cors_headers()
                self.end_headers()
                
        except Exception as e:
            print(f"Error in DELETE: {e}", file=sys.stderr)
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode())

def main():
    # Check if file-ops.sh exists
    if not os.path.exists(FILE_OPS_SCRIPT):
        print(f"Error: {FILE_OPS_SCRIPT} not found", file=sys.stderr)
        sys.exit(1)
    
    # Make sure it's executable
    os.chmod(FILE_OPS_SCRIPT, 0o755)
    
    # Create server
    server = http.server.HTTPServer(('localhost', PORT), StorageHandler)
    
    print(f"Storage server running on port {PORT}")
    print(f"Endpoints: /ping, /list, /load/:id, /save, /delete/:id")
    sys.stdout.flush()
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down storage server...")
        server.shutdown()

if __name__ == '__main__':
    main()



